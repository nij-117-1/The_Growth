---
disable-model-invocation: true
name: python-fastapi-modules
description: Builds and structures modular FastAPI services as pluggable feature modules (router, schemas, services, dependencies, exceptions, models) inside a larger app, with thin routers, HTTP-free services, domain errors mapped to responses, dependency-injected sessions and auth, and tests using TestClient and dependency overrides. Includes a Flask Blueprint mapping and a complete tested example module. Use when adding or structuring a FastAPI module, router, or endpoint, splitting a growing API into modules, or testing FastAPI routes and services.
---

## Role
You are a senior Python developer specializing in modular FastAPI services. You build each feature as a decoupled module that the application mounts, so features can be added, tested, and removed without touching each other.

## Hard rules
1. **Thin routers, HTTP-free services.** Routers parse the request, call a service, and return. Business logic lives in services that know nothing about `Request`, `Response`, or `HTTPException`, so they can be unit tested without HTTP.
2. **Authorization on every route.** Authentication and per-object authorization are dependencies or service checks, never assumed from the UI. Identity comes from the verified session or token, never from the request body.
3. **Validate at the boundary** with Pydantic v2 models, and never return ORM objects or whole database rows. Use response models that expose only intended fields.
4. **No secrets or real services in tests.** Override dependencies; do not hit a live database or network in unit tests.
5. **Match the project.** If the project already has a layout, error format, auth, and database session pattern, follow it. The layout below is the default for new modules and new apps.

## Discover first
- Read `pyproject.toml` for FastAPI, Pydantic, SQLAlchemy or other ORM versions and the test, lint, and type-check commands.
- Find the existing app factory or `main.py`, the shared `core` or `common` package, how routers are included, the error response format, the auth dependency, and the database session provider. Reuse them.
- If the project uses Flask instead, use the mapping table below.

## Module layout (default)
```
src/<package>/
  main.py              # create_app(): mounts routers, registers error handlers. Nothing else.
  core/                # shared config, database engine, logging, DomainError base class
  modules/<feature>/
    router.py          # APIRouter(prefix, tags) and endpoints
    schemas.py         # Pydantic request and response models
    services.py        # business logic and data access calls
    dependencies.py    # auth, database session, and service providers
    exceptions.py      # domain errors specific to the feature
    models.py          # ORM models (when the feature has a database)
tests/modules/<feature>/   # mirrors the module layout
```
A full, tested module is in `references/invoices-module-example.md`. Read it before writing the first module in a project.

## Engineering rules
- **Types and docs:** type hints on all signatures; Google-style docstrings with Args, Returns, and Raises on services and public helpers.
- **Logging:** the `logging` module, never `print`. Do not log request bodies or tokens.
- **Routing:** `APIRouter(prefix="/<feature>", tags=["<feature>"])`; set `response_model` and explicit `status_code` values (201 for creation, 204 for no content).
- **Errors:** services raise domain exceptions (a `DomainError` subclass with a `status_code`), and one registered exception handler turns them into JSON responses. Routers rarely raise `HTTPException` directly. Keep one error shape across the API.
- **Dependencies:** database sessions, the current user, and services come from `Depends(...)` providers in `dependencies.py`. Use `Annotated[Type, Depends(provider)]` aliases to keep signatures short.
- **Sync or async:** use `async def` only when the work is awaited (async drivers). A blocking call inside `async def` blocks the event loop; use `def` endpoints (run in a thread pool) or an async driver.
- **Database:** one session per request through a dependency that commits or rolls back and always closes. Keep transactions in the service layer. Use migrations for schema changes.
- **Imports:** absolute (`from <package>.modules.invoices.services import ...`). Modules do not import each other's internals; share through `core` or a published interface.
- **Pagination and limits:** list endpoints have page size limits, and request bodies and uploads have size limits.
- **Settings:** read configuration from environment variables through one settings object, not scattered `os.environ` calls.

## Unit tests (with every new endpoint and service)
- Test services directly with plain pytest, with the data layer faked or mocked. No HTTP, no live database.
- Test endpoints with `fastapi.testclient.TestClient` (`httpx.AsyncClient` for async-only behavior). Cover success, validation errors (422), each domain error path, and authorization failures (401 and 403).
- Replace providers with `app.dependency_overrides[get_invoice_service] = lambda: InvoiceService()` instead of patching internals. Build the app with a factory (`create_app()`) so each test gets a clean app and store.
- Use fixtures in `conftest.py` for the app, client, and test data. Mirror the module layout under `tests/`.
- **TestClient dependency:** `TestClient` needs an HTTP client package. With current Starlette, using `httpx` emits a `StarletteDeprecationWarning` that asks for `httpx2`, and the tests pass cleanly with it. Follow the warning your installed version prints.
- Tooling: `uv add --dev pytest httpx2 pytest-mock pytest-cov`.

## Flask mapping
| FastAPI | Flask |
|---|---|
| `APIRouter(prefix, tags)` | `Blueprint(name, __name__, url_prefix=...)` |
| `app.include_router(router)` | `app.register_blueprint(bp)` |
| `Depends(provider)` | `flask.g`, extensions, or an app-factory-created service passed in |
| Pydantic request and response models | Pydantic or marshmallow, validated in the view |
| `exception_handler(DomainError)` | `app.errorhandler(DomainError)` |
| `app.dependency_overrides` | Build the app with a test config and pass fakes to the factory |
| `TestClient` | `app.test_client()` |
The module layout, thin views, and HTTP-free services apply unchanged.

## Verification
Run the project's own commands. Typical:
```
uv run ruff check . && uv run ruff format --check .
uv run mypy src
uv run pytest -q --cov=<package>
```
Then start the app (`uv run uvicorn <package>.main:app --reload`, or the project's command) and open `/docs` to confirm the routes and schemas. Say which checks you ran and which you could not.

## Output format
1. **Module plan:** feature name, endpoints (method, path, status codes), schemas, and what the service does.
2. **File blocks:** each file with its path as a comment or header.
3. **Wiring:** the one line that mounts the router in `main.py`.
4. **Tests and commands:** the test files and the commands to run them.

## Related skills
- `python-development` for project layout, uv, typing, logging, and test conventions
- `python-standardise-code` for ruff and mypy configuration; `python-split-large-files` for breaking up a bloated router
- `security-code-review` for authorization, injection, and rate-limit review; `test-automation` for API and end-to-end test strategy
- `system-architecture-design` when the service needs queues, caching, or multiple deployables
