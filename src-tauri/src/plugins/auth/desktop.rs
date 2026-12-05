//! Authorization Code Grant w/ PKCE
//! https://docs.rs/oauth2/latest/oauth2/index.html#other-examples
//! https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow
//! https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-browser/docs/login-user.md
//!
use crate::error::{Error, Result};
use openidconnect::{
    ClientId, CsrfToken, EmptyAdditionalClaims, EmptyExtraTokenFields, EndpointMaybeSet,
    EndpointNotSet, EndpointSet, IdTokenFields, Nonce, PkceCodeChallenge, PkceCodeVerifier,
    RedirectUrl, Scope, StandardErrorResponse, StandardTokenResponse,
    core::{
        CoreAuthenticationFlow, CoreClient, CoreErrorResponseType, CoreGenderClaim,
        CoreJweContentEncryptionAlgorithm, CoreJwsSigningAlgorithm, CoreProviderMetadata,
        CoreTokenType,
    },
};
use std::collections::HashMap;
use tauri::{Emitter, Manager, Url};
use tauri_plugin_http::reqwest::{ClientBuilder, redirect::Policy};
use tokio::sync::Mutex;

pub type AuthAppState = Mutex<Option<AuthState>>;
pub type AuthResponse = StandardTokenResponse<
    IdTokenFields<
        EmptyAdditionalClaims,
        EmptyExtraTokenFields,
        CoreGenderClaim,
        CoreJweContentEncryptionAlgorithm,
        CoreJwsSigningAlgorithm,
    >,
    CoreTokenType,
>;

//pub const MODRINTH_CLIENT_ID: &str = env!("VITE_MODRINTH_CLIENT_ID");
pub const EVENT_LOGIN_WINDOW_DESTORYED: &str = "rmcl-auth-login-window-destroyed";
/// Note: You must use the consumers AAD tenant to sign in with the XboxLive.signin scope.
/// Dissover: v2.0/.well-known/openid-configuration
pub const AUTHORITY: &str =
    "https://login.microsoftonline.com/consumers/v2.0/.well-known/openid-configuration";
const SCOPES_SUBSET: &str = "XboxLive.SignIn XboxLive.offline_access openid profile offline_access";
pub const CALLBACK_URI: &str = "rmcl://ms/authorize";
//pub const MODRINTH_CALLBACK_URI: &str = "rmcl://modrinth/authorize";
//pub const MODRINTH_ENDPOINT: &str = "https://api.modrinth.com";
pub struct AuthState {
    pub flow: Option<(CsrfToken, PkceCodeVerifier)>,
    pub client: CoreClient<
        EndpointSet,
        EndpointNotSet,
        EndpointNotSet,
        EndpointNotSet,
        EndpointMaybeSet,
        EndpointMaybeSet,
    >,
}

impl AuthState {
    async fn new() -> Result<Self> {
        let client_id = ClientId::new(env!("VITE_CLIENT_ID").to_string());
        let http_client = ClientBuilder::new().build()?;
        let provider: CoreProviderMetadata =
            http_client.get(AUTHORITY).send().await?.json().await?;

        let client = CoreClient::from_provider_metadata(provider, client_id, None)
            .set_redirect_uri(RedirectUrl::new(CALLBACK_URI.to_string())?);

        Ok(Self { flow: None, client })
    }

    /// generate login url for the authorization code flow; the code comes back as query params
    pub fn generate_url(&mut self, scopes: Vec<Scope>) -> Result<Url> {
        let (pkce_challenge, pkce_verifier) = PkceCodeChallenge::new_random_sha256();

        // nonce is required by the API but unchecked: the id token comes from the token endpoint over TLS, state + PKCE guard the code
        let (auth_url, csrf_token, _) = self
            .client
            .authorize_url(
                CoreAuthenticationFlow::AuthorizationCode,
                CsrfToken::new_random,
                Nonce::new_random,
            )
            .add_scopes(scopes)
            .set_pkce_challenge(pkce_challenge)
            .url();

        self.flow = Some((csrf_token, pkce_verifier));

        // the url scopes get concated with '+' by the url package but microsoft oauth expects a space sepearted list of scopes.
        // so we replace '+' with url expected space
        let rurl = auth_url.to_string().replace('+', "%20");
        let url = Url::parse(&rurl)?;

        Ok(url)
    }

    pub async fn validate(&mut self, url: Url) -> Result<AuthResponse> {
        let query: HashMap<String, String> = url.query_pairs().into_owned().collect();
        if let Some(code) = query.get("error") {
            let description = query
                .get("error_description")
                .map_or("Unknown Error".to_string(), |x| x.to_owned());

            return Err(Error::Reason(format!(
                r#""code":"{}","reason":"{}""#,
                code, description
            )));
        }

        let code = query
            .get("code")
            .ok_or_else(|| Error::Reason("Missing code".to_string()))?;
        let state = query
            .get("state")
            .ok_or_else(|| Error::Reason("Missing state".to_string()))?;

        let http_client = ClientBuilder::new().redirect(Policy::none()).build()?;
        let (crsf, pkce_verifier) = self
            .flow
            .take()
            .ok_or_else(|| Error::Reason("Invalid flow".to_string()))?;

        if crsf.secret() != state {
            return Err(Error::Reason("Invalid state".to_string()));
        }

        let token_url = self
            .client
            .token_uri()
            .ok_or_else(|| Error::Reason("Failed to get token url".to_string()))?;

        let mut params = HashMap::new();
        params.insert("code", code.to_owned());
        params.insert("scope", SCOPES_SUBSET.to_string());
        params.insert("client_id", self.client.client_id().to_string());
        params.insert(
            "redirect_uri",
            self.client
                .redirect_uri()
                .ok_or_else(|| Error::Reason("Failed to get redirect".to_string()))?
                .to_string(),
        );
        params.insert("grant_type", "authorization_code".to_string());
        params.insert("code_verifier", pkce_verifier.into_secret());

        let response = http_client
            .post(token_url.as_str())
            .form(&params)
            .send()
            .await?;

        let status = response.status();
        if !status.is_success() {
            let error_data = response
                .json::<StandardErrorResponse<CoreErrorResponseType>>()
                .await?;

            log::error!("{}", error_data);

            return Err(Error::Auth(error_data));
        }

        let data = response.json::<AuthResponse>().await?;

        Ok(data)
    }

    pub async fn refresh(&self, refresh_token: &str) -> Result<AuthResponse> {
        let token_url = self
            .client
            .token_uri()
            .ok_or_else(|| Error::Reason("Missing token url".to_string()))?
            .to_string();

        let http_client = ClientBuilder::new().redirect(Policy::none()).build()?;

        let mut params = HashMap::new();

        params.insert("client_id", self.client.client_id().as_str());
        params.insert("scope", SCOPES_SUBSET);
        params.insert("grant_type", "refresh_token");
        params.insert("refresh_token", refresh_token);

        let response = http_client.post(token_url).form(&params).send().await?;
        let status = response.status();
        if !status.is_success() {
            let error_data = response
                .json::<StandardErrorResponse<CoreErrorResponseType>>()
                .await?;

            log::error!("{}", error_data);

            return Err(Error::Auth(error_data));
        }

        let data = response.json::<AuthResponse>().await?;

        Ok(data)
    }
}

/// Fetch Microsoft's login metadata on first use, so the app still starts offline.
pub async fn get_auth(state: &mut Option<AuthState>) -> Result<&mut AuthState> {
    if state.is_none() {
        *state = Some(AuthState::new().await?);
    }
    Ok(state.as_mut().expect("auth state was just set"))
}

pub fn is_microsoft_callback(url: &Url) -> bool {
    url.as_str().starts_with(CALLBACK_URI)
}

pub async fn validate_code<R: tauri::Runtime>(app: tauri::AppHandle<R>, url: Url) -> Result<()> {
    let state = app.state::<AuthAppState>();
    let mut ls = state.lock().await;

    let result = match ls.as_mut() {
        Some(auth) => auth.validate(url).await,
        None => Err(Error::Reason("Invalid flow".to_string())),
    };

    match result {
        Ok(data) => {
            if let Err(err) = app.emit("rmcl-auth-login-success", data) {
                log::error!("{}", err);
            }
        }
        Err(error) => {
            log::error!("Microsoft login failed: {}", error);
            if let Err(err) = app.emit("rmcl-auth-login-error", error.to_string()) {
                log::error!("{}", err);
            }
        }
    }

    if let Some(win) = app.get_webview_window("login") {
        if let Err(err) = win.close() {
            log::error!("{}", err);
        }
    }

    Ok(())
}
