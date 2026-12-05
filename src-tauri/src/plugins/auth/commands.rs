use super::desktop::{
    AuthAppState, EVENT_LOGIN_WINDOW_DESTORYED, get_auth, is_microsoft_callback, validate_code,
};
use crate::{error::Result, plugins::auth::desktop::AuthResponse};
use tauri::{Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder, WindowEvent};

#[tauri::command]
pub async fn refresh(state: State<'_, AuthAppState>, token: String) -> Result<AuthResponse> {
    let mut sl = state.lock().await;
    get_auth(&mut sl).await?.refresh(&token).await
}

#[tauri::command]
pub async fn authenticate<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    state: State<'_, AuthAppState>,
    scopes: Vec<openidconnect::Scope>,
) -> Result<bool> {
    if let Some(window) = app.get_webview_window("login") {
        if let Err(err) = window.close() {
            log::error!("{}", err);
        }
    }

    let mut sl = state.lock().await;
    let url = get_auth(&mut sl).await?.generate_url(scopes)?;

    // WebKitGTK hangs on Microsoft's GetOneTimeCode.srf; the system browser returns via the rmcl:// deep link
    // shortcut: no cancel event on Linux, so closing the browser tab leaves the login pending; add a timeout if users report stuck logins
    if cfg!(target_os = "linux") {
        use tauri_plugin_opener::OpenerExt;
        app.opener()
            .open_url(url.as_str(), None::<&str>)
            .map_err(|e| crate::error::Error::Reason(e.to_string()))?;
        return Ok(true);
    }

    let nav_handle = app.clone();
    let window = WebviewWindowBuilder::new(&app, "login", WebviewUrl::External(url))
        // catch the redirect in-app so WebView2 never shows the "open rmcl://" prompt
        .on_navigation(move |url| {
            if !is_microsoft_callback(url) {
                return true;
            }
            let (handle, url) = (nav_handle.clone(), url.clone());
            tauri::async_runtime::spawn(async move {
                if let Err(err) = validate_code(handle, url).await {
                    log::error!("{}", err);
                }
            });
            false
        })
        .title("Login")
        .inner_size(484.0, 600.0)
        .focused(true)
        .center()
        .build()?;

    let handle = app.clone();
    window.on_window_event(move |event| {
        if let WindowEvent::Destroyed = event {
            if let Err(err) = handle.emit(EVENT_LOGIN_WINDOW_DESTORYED, true) {
                log::error!("{}", err);
            };
        }
    });

    Ok(true)
}
