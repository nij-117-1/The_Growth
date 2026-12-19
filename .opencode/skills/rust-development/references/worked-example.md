# Worked example: typed errors, lock discipline, timeouts, and tests

A small crate that follows `SKILL.md`. It was built with Rust 1.100 (edition 2024) and passes `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test` (4 tests), and the binary runs. Clippy's `await_holding_lock` lint was confirmed to fail the build when a `MutexGuard` is held across `.await`.

Contents: Cargo.toml, src/lib.rs, src/bin/demo.rs, Checks

## Cargo.toml
```toml
[package]
name = "rs_demo"
version = "0.1.0"
edition = "2024"

[dependencies]
anyhow = "1.0.105"
serde = { version = "1.0.230", features = ["derive"] }
thiserror = "2.0.21"
tokio = { version = "1.54.2", features = ["rt-multi-thread", "macros", "time", "sync"] }
```

## src/lib.rs
```rust
//! Small library demonstrating typed errors, lock discipline, and testable async code.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Errors returned by this crate.
#[derive(Debug, Error, PartialEq, Eq)]
pub enum CacheError {
    /// The key was not present.
    #[error("key not found: {0}")]
    NotFound(String),
    /// The upstream call took too long.
    #[error("upstream timed out after {0:?}")]
    Timeout(Duration),
    /// The shared state lock was poisoned by a panic in another thread.
    #[error("cache lock poisoned")]
    Poisoned,
}

/// A value stored in the cache.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Entry {
    /// Stored text.
    pub value: String,
}

/// Thread-safe in-memory cache.
#[derive(Debug, Default, Clone)]
pub struct Cache {
    inner: Arc<Mutex<HashMap<String, Entry>>>,
}

impl Cache {
    /// Insert a value.
    ///
    /// # Errors
    /// Returns [`CacheError::Poisoned`] if the lock is poisoned.
    pub fn put(&self, key: &str, value: &str) -> Result<(), CacheError> {
        let mut map = self.inner.lock().map_err(|_| CacheError::Poisoned)?;
        map.insert(
            key.to_owned(),
            Entry {
                value: value.to_owned(),
            },
        );
        Ok(())
    }

    /// Fetch a value.
    ///
    /// # Errors
    /// Returns [`CacheError::NotFound`] when the key is missing.
    pub fn get(&self, key: &str) -> Result<Entry, CacheError> {
        let map = self.inner.lock().map_err(|_| CacheError::Poisoned)?;
        map.get(key)
            .cloned()
            .ok_or_else(|| CacheError::NotFound(key.to_owned()))
    }
}

/// Fetch from the cache, or from `upstream` with a timeout, without holding the lock across `.await`.
///
/// # Errors
/// Returns [`CacheError::Timeout`] if `upstream` is too slow.
pub async fn get_or_fetch<F, Fut>(
    cache: &Cache,
    key: &str,
    limit: Duration,
    upstream: F,
) -> Result<Entry, CacheError>
where
    F: FnOnce() -> Fut,
    Fut: std::future::Future<Output = String>,
{
    if let Ok(hit) = cache.get(key) {
        return Ok(hit); // lock was released when `get` returned
    }
    let value = tokio::time::timeout(limit, upstream())
        .await
        .map_err(|_| CacheError::Timeout(limit))?;
    cache.put(key, &value)?;
    cache.get(key)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn missing_key_is_not_found() {
        let cache = Cache::default();
        assert_eq!(cache.get("a"), Err(CacheError::NotFound("a".into())));
    }

    #[test]
    fn put_then_get_round_trips() -> Result<(), CacheError> {
        let cache = Cache::default();
        cache.put("a", "1")?;
        assert_eq!(cache.get("a")?.value, "1");
        Ok(())
    }

    #[tokio::test]
    async fn slow_upstream_times_out() {
        let cache = Cache::default();
        let slow = || async {
            tokio::time::sleep(Duration::from_millis(200)).await;
            "late".to_owned()
        };
        let err = get_or_fetch(&cache, "k", Duration::from_millis(10), slow)
            .await
            .unwrap_err();
        assert!(matches!(err, CacheError::Timeout(_)));
    }

    #[tokio::test]
    async fn fast_upstream_is_cached() -> Result<(), CacheError> {
        let cache = Cache::default();
        let got = get_or_fetch(&cache, "k", Duration::from_secs(1), || async {
            "v".to_owned()
        })
        .await?;
        assert_eq!(got.value, "v");
        assert_eq!(cache.get("k")?.value, "v");
        Ok(())
    }
}
```

## src/bin/demo.rs
```rust
//! Thin binary: parse input, call the library, add context to errors.

use std::time::Duration;

use anyhow::{Context, Result};
use rs_demo::{Cache, get_or_fetch};

#[tokio::main]
async fn main() -> Result<()> {
    let cache = Cache::default();
    let entry = get_or_fetch(&cache, "greeting", Duration::from_secs(1), || async {
        "hello".to_owned()
    })
    .await
    .context("fetching greeting")?;
    println!("{}", entry.value);
    Ok(())
}
```

## Checks
```
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
cargo run --bin demo
```
