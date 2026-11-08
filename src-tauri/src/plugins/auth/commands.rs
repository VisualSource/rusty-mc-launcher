use super::desktop::{
    AUTHORITY, AuthAppState, EVENT_LOGIN_WINDOW_DESTORYED, is_microsoft_callback, validate_code,
};
use crate::{error::Result, plugins::auth::desktop::AuthResponse};
use tauri::{Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder, WindowEvent};

#[tauri::command]
pub async fn logout<R: tauri::Runtime>(_app: tauri::AppHandle<R>) -> Result<()> {
    let _logout_url = format!(
        "{}/oauth2/v2.0/logout?post_logout_redirect_uri=rmcl%3A%2F%2Fms%2Flogout",
        AUTHORITY
    );
    Ok(())
}

#[tauri::command]
pub async fn refresh(state: State<'_, AuthAppState>, token: String) -> Result<AuthResponse> {
    let sl = state.lock().await;
    sl.refresh(&token).await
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
    let url = sl.generate_url(scopes)?;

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
