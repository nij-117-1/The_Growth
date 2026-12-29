# Python testing guide

## Tools
- Use what existing tests use, including `unittest`.
- If the project has no tests: PyTest, `httpx` or `requests` for APIs, Playwright for Python for UI.
- Install into the project's own environment (`uv`, Poetry, or a virtualenv), never the system Python, and ask first.

## Data safety guard
Adapt the variable names to the ones the code really reads, and add every other data target.
```python
# conftest.py, at module level so it runs before the app is imported
import atexit
import os
import shutil
import socket
import tempfile
from urllib.parse import urlsplit

_DIR = tempfile.mkdtemp(prefix="app-test-")
atexit.register(shutil.rmtree, _DIR, ignore_errors=True)
_LOCAL = {"127.0.0.1", "::1", "localhost"}

# Never inherit DATABASE_URL. The fallback points nowhere, so nothing real is reached.
_db = os.environ.get("TEST_DATABASE_URL", "postgresql://127.0.0.1:1/unset_test")
_url = urlsplit(_db)
if _url.hostname not in _LOCAL or not _url.path.endswith("_test"):
    raise RuntimeError("Refusing to run: TEST_DATABASE_URL is not a local _test database")

os.environ.update(DATA_DIR=_DIR, DATABASE_URL=_db, OPENAI_API_KEY="test-dummy")

_connect = socket.socket.connect


def _local_only(self: socket.socket, address):
    if self.family in (socket.AF_INET, socket.AF_INET6) and address[0] not in _LOCAL:
        raise RuntimeError("Unexpected network call in a test")
    return _connect(self, address)


socket.socket.connect = _local_only
```
- The socket block does not cover every client (some C drivers connect on their own), so fake those too.
- Check that the app does not load `.env` with `override=True`, which would replace these values.
- For SQLite, use a file under `tmp_path`.

## Patterns
- `tmp_path` for files and `monkeypatch` for environment and attributes; both undo themselves.
- Fixtures with `yield` for setup and teardown; keep shared ones in `conftest.py`.
- `@pytest.mark.parametrize` for repeated cases.
- FastAPI: `TestClient`, or `httpx.AsyncClient` with `ASGITransport`; replace the database and model clients with `app.dependency_overrides` and clear it afterwards.
- Async code: use the plugin the project has (`pytest-asyncio` or `anyio`).
- Type hints on fixtures.

## Commands
- `python -m pytest -q`; one test with `python -m pytest path/test_x.py::test_name`
- Parallel: `-n auto` (needs `pytest-xdist`). Random order: `pytest-randomly`.
- `unittest`: `python -m unittest`
