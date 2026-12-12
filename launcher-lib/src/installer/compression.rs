use async_zip::base::read1::{ZipOptions, seek::ZipArchiveReader};
use futures::AsyncReadExt;
use log::debug;
use normalize_path::NormalizePath;
use serde::de::DeserializeOwned;
use std::path::{Path, PathBuf};
use tokio::{
    fs::{self, File, OpenOptions},
    io::BufReader,
};
use tokio_util::compat::{Compat, TokioAsyncReadCompatExt, TokioAsyncWriteCompatExt};

use crate::error::{Error, Result};

type Archive = ZipArchiveReader<Compat<BufReader<File>>>;

/// Gets the main class from the MANIFEST.MF inside of a java jar file
pub async fn get_mainclass(file: &Path) -> Result<String> {
    let archive = open_archive(File::open(file).await?).await?;

    let idx = archive
        .find(b"META-INF/MANIFEST.MF")?
        .next()
        .ok_or(Error::NotFound("Failed to get index of file".to_string()))?; // could be lowercase, tools should have it uppercase, just going to ignore for now.

    let mut entry_reader = archive.file_oneshot(idx).await?;

    let mut buffer = String::new();
    let bytes = entry_reader.read_to_string(&mut buffer).await?;

    debug!("Read {} bytes from archive", bytes);

    let (_, main_class) = lazy_regex::regex_captures!(r"Main-Class: (?<main_class>.+)", &buffer)
        .ok_or(Error::NotFound("Failed to get main class".to_string()))?;

    Ok(main_class.trim().to_owned())
}

/// open archive
pub async fn open_archive(file: File) -> Result<Archive> {
    let archive = tokio::io::BufReader::new(file).compat();
    ZipArchiveReader::open_with_options(archive, ZipOptions::untrusted())
        .await
        .map_err(Error::from)
}

/// extract a file from archive and parse json.
pub async fn parse_extract<T>(archive: &mut Archive, filepath: &str) -> Result<T>
where
    T: DeserializeOwned,
{
    let idx = archive
        .find(filepath.as_bytes())?
        .next()
        .ok_or(Error::NotFound("Failed to get index of file".to_string()))?;

    let mut entry = archive.file(idx).await?;

    let size = entry.lf().uncompressed_size()?;

    let mut buffer = Vec::with_capacity(size as usize);
    let bytes = entry.read_to_end(&mut buffer).await?;

    debug!("Read {} bytes from archive, expected size {}", bytes, size);

    serde_json::from_slice::<T>(&buffer).map_err(Error::from)
}

/// extract a file from a archive
pub async fn extract_file_to(
    archive: &mut Archive,
    filename: &str,
    outdir: &Path,
    override_file: bool,
) -> Result<u64> {
    let file_index = archive
        .find(filename.as_bytes())?
        .next()
        .ok_or(Error::NotFound("Failed to get index of file".to_string()))?;

    extract_file_at(archive, file_index, outdir, "", override_file).await
}

/// Extract a directory in the archive into outdir, without the `dir` prefix
pub async fn extract_dir(
    archive: &mut Archive,
    dir: &str,
    outdir: &Path,
    override_files: bool,
) -> Result<()> {
    let inner = archive.inner().clone();
    for (idx, cdr) in inner.cdrs().iter().enumerate() {
        let name = cdr
            .insecure_file_name
            .as_str()
            .ok_or(Error::Generic("Failed to get archive path".to_string()))?;

        if name.starts_with(dir) {
            debug!("Extracting file {}", name);
            extract_file_at(archive, idx, outdir, dir, override_files).await?;
        }
    }

    Ok(())
}

/// Extract all files from archive
pub async fn extract_all(archive: &mut Archive, outdir: &Path, override_files: bool) -> Result<()> {
    let inner = archive.inner().clone();
    for (idx, _) in inner.cdrs().iter().enumerate() {
        extract_file_at(archive, idx, outdir, "", override_files).await?;
    }

    Ok(())
}

async fn extract_file_at(
    archive: &mut Archive,
    index: usize,
    outdir: &Path,
    strip_prefix: &str,
    override_file: bool,
) -> Result<u64> {
    let mut entry = archive.file(index).await?;

    let header = entry.lf();

    let unsafe_filename = header
        .insecure_file_name
        .as_str()
        .ok_or(Error::Generic("Failed to get filename".to_string()))?;

    let is_dir = unsafe_filename.ends_with('/');

    let filename = sanitize_file_path(unsafe_filename.trim_prefix(strip_prefix));
    let file_path = outdir.join(filename).normalize();

    debug!("Extracting file to {}", file_path.to_string_lossy());

    if is_dir {
        if !file_path.exists() {
            fs::create_dir_all(&file_path).await?;
        }
        Ok(0)
    } else {
        if file_path.exists() && file_path.is_file() {
            if !override_file {
                return Ok(0);
            }
            tokio::fs::remove_file(&file_path).await?;
        }

        if let Some(parent) = file_path.parent()
            && !parent.exists()
        {
            fs::create_dir_all(&parent).await?;
        }

        let writer = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&file_path)
            .await?;

        let bytes = futures::io::copy(&mut entry, &mut writer.compat_write()).await?;
        debug!("Extracted {} bytes from archive", bytes);

        Ok(bytes)
    }
}

fn sanitize_file_path(path: &str) -> PathBuf {
    // Replaces backwards slashes
    path.replace('\\', "/")
        // Sanitizes each component
        .split('/')
        .map(sanitize_filename::sanitize)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use async_zip::{Compression, ZipEntryBuilder, tokio::write::ZipFileWriter};

    /// Fresh empty dir per test, so tests don't need fixture files and can run in parallel.
    async fn test_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("rmcl-compression-{name}"));
        let _ = fs::remove_dir_all(&dir).await;
        fs::create_dir_all(&dir).await.unwrap();
        dir
    }

    /// Writes a zip at `path` with the given (name, contents) entries. Names ending in '/' are dirs.
    async fn make_zip(path: &Path, entries: &[(&str, &str)]) {
        let mut writer = ZipFileWriter::with_tokio(File::create(path).await.unwrap());
        for (name, data) in entries {
            let entry = ZipEntryBuilder::new((*name).into(), Compression::Deflate);
            writer
                .write_entry_whole(entry, data.as_bytes())
                .await
                .unwrap();
        }
        writer.close().await.unwrap();
    }

    async fn open(path: &Path) -> Archive {
        open_archive(File::open(path).await.unwrap()).await.unwrap()
    }

    async fn read(path: impl AsRef<Path>) -> String {
        fs::read_to_string(path).await.unwrap()
    }

    #[tokio::test]
    async fn test_open_archive() {
        let dir = test_dir("open").await;
        let zip = dir.join("a.zip");
        make_zip(&zip, &[("a.txt", "a"), ("b/c.txt", "c")]).await;

        let archive = open(&zip).await;
        assert!(archive.find(b"a.txt").unwrap().next().is_some());
        assert!(archive.find(b"b/c.txt").unwrap().next().is_some());
        assert!(archive.find(b"missing.txt").unwrap().next().is_none());
    }

    #[tokio::test]
    async fn test_get_mainclass() {
        let dir = test_dir("mainclass").await;
        let jar = dir.join("installer.jar");
        make_zip(
            &jar,
            &[(
                "META-INF/MANIFEST.MF",
                "Manifest-Version: 1.0\r\nMain-Class: net.minecraftforge.installer.SimpleInstaller\r\n",
            )],
        )
        .await;

        let main_class = get_mainclass(&jar).await.unwrap();
        assert_eq!(main_class, "net.minecraftforge.installer.SimpleInstaller");
    }

    #[tokio::test]
    async fn test_get_mainclass_missing() {
        let dir = test_dir("mainclass-missing").await;
        let no_manifest = dir.join("a.jar");
        make_zip(&no_manifest, &[("a.txt", "a")]).await;
        assert!(get_mainclass(&no_manifest).await.is_err());

        let no_main = dir.join("b.jar");
        make_zip(
            &no_main,
            &[("META-INF/MANIFEST.MF", "Manifest-Version: 1.0\r\n")],
        )
        .await;
        assert!(get_mainclass(&no_main).await.is_err());
    }

    #[tokio::test]
    async fn test_parse_extract() {
        let dir = test_dir("parse").await;
        let zip = dir.join("a.zip");
        make_zip(
            &zip,
            &[("modrinth.index.json", r#"{"name":"pack","files":[1,2]}"#)],
        )
        .await;
        let mut archive = open(&zip).await;

        let value: serde_json::Value = parse_extract(&mut archive, "modrinth.index.json")
            .await
            .unwrap();
        assert_eq!(value, serde_json::json!({"name": "pack", "files": [1, 2]}));

        assert!(
            parse_extract::<serde_json::Value>(&mut archive, "missing.json")
                .await
                .is_err()
        );
    }

    #[tokio::test]
    async fn test_extract_file_to() {
        let dir = test_dir("extract-file").await;
        let zip = dir.join("a.zip");
        let out = dir.join("out");
        make_zip(
            &zip,
            &[("version.json", "new"), ("data/client.lzma", "lzma")],
        )
        .await;
        let mut archive = open(&zip).await;

        let bytes = extract_file_to(&mut archive, "data/client.lzma", &out, false)
            .await
            .unwrap();
        assert_eq!(bytes, 4);
        assert_eq!(read(out.join("data/client.lzma")).await, "lzma");

        // existing file is kept unless override is set
        fs::write(out.join("version.json"), "old").await.unwrap();
        extract_file_to(&mut archive, "version.json", &out, false)
            .await
            .unwrap();
        assert_eq!(read(out.join("version.json")).await, "old");

        extract_file_to(&mut archive, "version.json", &out, true)
            .await
            .unwrap();
        assert_eq!(read(out.join("version.json")).await, "new");

        assert!(
            extract_file_to(&mut archive, "missing.txt", &out, false)
                .await
                .is_err()
        );
    }

    #[tokio::test]
    async fn test_extract_dir() {
        let dir = test_dir("extract-dir").await;
        let zip = dir.join("a.zip");
        let out = dir.join("out");
        make_zip(
            &zip,
            &[
                ("install_profile.json", "{}"),
                ("maven/", ""),
                ("maven/net/forge/a.jar", "a"),
                ("maven/b.jar", "b"),
                ("other/c.jar", "c"),
            ],
        )
        .await;
        let mut archive = open(&zip).await;

        extract_dir(&mut archive, "maven", &out, false)
            .await
            .unwrap();

        // prefix is stripped, only files under the dir are extracted
        assert_eq!(read(out.join("net/forge/a.jar")).await, "a");
        assert_eq!(read(out.join("b.jar")).await, "b");
        assert!(!out.join("maven").exists());
        assert!(!out.join("install_profile.json").exists());
        assert!(!out.join("other").exists());
    }

    #[tokio::test]
    async fn test_extract_all() {
        let dir = test_dir("extract-all").await;
        let zip = dir.join("a.zip");
        let out = dir.join("out");
        make_zip(&zip, &[("empty/", ""), ("a.txt", "a"), ("b/c.txt", "c")]).await;
        let mut archive = open(&zip).await;

        extract_all(&mut archive, &out, false).await.unwrap();

        assert!(out.join("empty").is_dir());
        assert_eq!(read(out.join("a.txt")).await, "a");
        assert_eq!(read(out.join("b/c.txt")).await, "c");
    }

    #[tokio::test]
    async fn test_extract_does_not_escape_outdir() {
        let dir = test_dir("zip-slip").await;
        let zip = dir.join("a.zip");
        let out = dir.join("out");
        make_zip(&zip, &[("../evil.txt", "x"), ("..\\evil2.txt", "x")]).await;

        // rejecting the archive or entry is fine too; writing outside `out` is not
        if let Ok(file) = File::open(&zip).await
            && let Ok(mut archive) = open_archive(file).await
        {
            let _ = extract_all(&mut archive, &out, false).await;
        }

        assert!(!dir.join("evil.txt").exists());
        assert!(!dir.join("evil2.txt").exists());
    }

    #[test]
    fn test_sanitize_file_path() {
        assert_eq!(sanitize_file_path("a\\b/c.txt"), PathBuf::from("a/b/c.txt"));
        assert_eq!(sanitize_file_path("a/b:c.txt"), PathBuf::from("a/bc.txt"));
    }
}
