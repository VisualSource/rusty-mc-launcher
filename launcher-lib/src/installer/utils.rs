use log::{debug, warn};
use sha1::{Digest, Sha1};
use std::path::Path;
use std::time::Duration;
use tokio::fs::{File, create_dir_all};
use tokio::io::AsyncWriteExt;

use crate::error::{Error, Result};

lazy_static::lazy_static! {
    pub static ref REQUEST_CLIENT: reqwest::Client = {
        let mut headers = reqwest::header::HeaderMap::new();
        let header = reqwest::header::HeaderValue::from_str(
            &format!("VisualSource/rusty-mc-launcher/{}",env!("CARGO_PKG_VERSION"))
        ).expect("Failed to construct http client user agent");

        headers.insert(reqwest::header::USER_AGENT, header);

        reqwest::Client::builder()
        .tcp_keepalive(Some(std::time::Duration::from_secs(10)))
        .default_headers(headers)
        .build()
        .expect("Request client construct failed.")
    };
}
const FETCH_ATTEMPTS: usize = 5;

/// True if `path` stays inside the folder it is joined to: no `..`, root or drive prefix.
/// Use on any path that comes from a downloaded file (modpack index, third-party api).
pub fn is_safe_relative_path(path: &str) -> bool {
    !path.is_empty()
        && Path::new(path).components().all(|c| {
            matches!(
                c,
                std::path::Component::Normal(_) | std::path::Component::CurDir
            )
        })
}

/// Gets the sha1 hash of a file.
pub async fn get_file_hash(path: &Path) -> Result<String> {
    // sha1 0.11 no longer implements io::Write, so hash the bytes directly
    let bytes = tokio::fs::read(path).await?;
    debug!("File at {:?} has size of {} on disk", path, bytes.len());

    Ok(hex::encode(Sha1::digest(&bytes)))
}

/// Tries to download file from source.
/// If as sha1 hash is given, the output location is checked if the file exists and checks if hash
/// matches file at that location and does not try to download from remote source if hash matches
pub async fn download_file(
    source_url: &str,
    output_directory: &Path,
    auth: Option<&str>,
    sha1: Option<&str>,
) -> Result<()> {
    if let Some(parent) = output_directory.parent() {
        if !parent.exists() {
            create_dir_all(&parent).await?;
        }
    }

    if output_directory.exists() && output_directory.is_file() {
        if let Some(hash) = sha1 {
            log::debug!("File exists and has sha1 hash");
            if get_file_hash(output_directory).await? == hash {
                return Ok(());
            }
        } else {
            warn!(
                "File was found on disk but now removing it and redownloading from source as it can not be verified. {:?}",
                output_directory
            );
            tokio::fs::remove_file(&output_directory).await?;
        }
    }

    if source_url.is_empty() {
        return Err(Error::NotFound("No download url was provided".to_string()));
    }

    let mut last_error = Error::Generic(format!("Failed to download {}", source_url));
    for attempt in 1..=FETCH_ATTEMPTS {
        if attempt > 1 {
            let wait = 2_000 * attempt as u64;
            log::warn!(
                "Fetch Attempt {} | Duration {}ms | Task {} | Error {}",
                attempt,
                wait,
                source_url,
                last_error
            );
            tokio::time::sleep(Duration::from_millis(wait)).await;
        }

        let try_download = async {
            let mut req = REQUEST_CLIENT.request(reqwest::Method::GET, source_url);
            if let Some(auth_token) = auth {
                req = req.header(reqwest::header::AUTHORIZATION, auth_token);
            }
            // a 404/503 body must not be saved as the file
            let mut response = req.send().await?.error_for_status()?;

            let mut file = File::create(&output_directory).await?;
            let mut hasher = Sha1::new();
            while let Some(mut chunk) = response.chunk().await? {
                hasher.update(&chunk);
                file.write_all_buf(&mut chunk).await?;
            }
            file.shutdown().await?;

            if let Some(hash) = sha1 {
                if hex::encode(hasher.finalize()) != hash {
                    return Err(Error::Sha1Error);
                }
            }
            Ok(())
        };

        match try_download.await {
            Ok(()) => return Ok(()),
            Err(err) => last_error = err,
        }
    }

    Err(last_error)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_is_safe_relative_path() {
        assert!(is_safe_relative_path("mods/sodium.jar"));
        assert!(is_safe_relative_path("config/a/b.toml"));
        assert!(!is_safe_relative_path("../../evil.bat"));
        assert!(!is_safe_relative_path("mods/../../evil.bat"));
        assert!(is_safe_relative_path("./mods/x.jar"));
        assert!(!is_safe_relative_path(""));
        #[cfg(windows)]
        {
            assert!(!is_safe_relative_path("C:\\Windows\\evil.dll"));
            assert!(!is_safe_relative_path("\\evil.dll"));
        }
        #[cfg(not(windows))]
        assert!(!is_safe_relative_path("/etc/evil"));
    }

    fn init() {
        let _ = env_logger::builder()
            .filter_level(log::LevelFilter::max())
            .is_test(true)
            .try_init();
    }

    #[tokio::test]
    async fn test_download() {
        init();
        let dir = std::env::temp_dir().join("test.jar");
        log::info!("{}", dir.to_string_lossy());
        download_file("https://piston-data.mojang.com/v1/objects/05b6f1c6b46a29d6ea82b4e0d42190e42402030f/client.jar", &dir, None, Some("05b6f1c6b46a29d6ea82b4e0d42190e42402030f"))
            .await
            .expect("Failed to download");
    }
}
