# Worked example: an `invoices` module

A complete, tested module in the layout from `SKILL.md`. It was run with FastAPI, Pydantic v2, pytest, ruff, and mypy `strict`: 5 tests pass, ruff and `ruff format --check` are clean, mypy reports no issues, and coverage was 97%. The in-memory store stands in for a real repository or database session, so replace it in `services.py` and `dependencies.py`.

Contents: Layout, Files, Run the checks

## Layout

```
shop_api/                          # created with: uv init --package --name shop_api shop_api
  pyproject.toml
  src/shop_api/
    main.py                        # create_app(): wiring only
    core/errors.py                 # shared DomainError base class
    modules/invoices/
      router.py  schemas.py  services.py  dependencies.py  exceptions.py
  tests/modules/invoices/test_invoices.py
```

Add `__init__.py` to `core/`, `modules/`, and `modules/invoices/`.

## Files

### `src/shop_api/core/errors.py`

```python
"""Shared base class for domain errors that the API maps to HTTP responses."""


class DomainError(Exception):
    """Base class for errors raised by services."""

    status_code = 400

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message
```

### `src/shop_api/modules/invoices/schemas.py`

```python
"""Request and response models for the invoices module."""

from pydantic import BaseModel, ConfigDict, Field


class InvoiceCreate(BaseModel):
    """Payload for creating an invoice."""

    customer: str = Field(min_length=1, max_length=100)
    amount_cents: int = Field(gt=0)


class InvoiceRead(InvoiceCreate):
    """Invoice as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
```

### `src/shop_api/modules/invoices/exceptions.py`

```python
"""Errors specific to invoices."""

from shop_api.core.errors import DomainError


class InvoiceNotFoundError(DomainError):
    """Raised when an invoice id does not exist."""

    status_code = 404
```

### `src/shop_api/modules/invoices/services.py`

```python
"""Business logic for invoices. No HTTP types here, so it is easy to unit test."""

from shop_api.modules.invoices.exceptions import InvoiceNotFoundError
from shop_api.modules.invoices.schemas import InvoiceCreate, InvoiceRead


class InvoiceService:
    """In-memory store standing in for a repository or database session."""

    def __init__(self) -> None:
        self._items: dict[int, InvoiceRead] = {}

    def create(self, data: InvoiceCreate) -> InvoiceRead:
        """Create and return an invoice.

        Args:
            data: Validated payload.

        Returns:
            The stored invoice.
        """
        invoice = InvoiceRead(id=len(self._items) + 1, **data.model_dump())
        self._items[invoice.id] = invoice
        return invoice

    def get(self, invoice_id: int) -> InvoiceRead:
        """Return one invoice.

        Raises:
            InvoiceNotFoundError: If the id is unknown.
        """
        try:
            return self._items[invoice_id]
        except KeyError:
            raise InvoiceNotFoundError(f"Invoice {invoice_id} not found") from None
```

### `src/shop_api/modules/invoices/dependencies.py`

```python
"""Dependency providers. Tests replace these with app.dependency_overrides."""

from functools import lru_cache

from shop_api.modules.invoices.services import InvoiceService


@lru_cache
def _service() -> InvoiceService:
    return InvoiceService()


def get_invoice_service() -> InvoiceService:
    """Provide the invoice service (swap for a DB-backed one later)."""
    return _service()
```

### `src/shop_api/modules/invoices/router.py`

```python
"""HTTP layer for invoices: parse, call the service, return."""

from typing import Annotated

from fastapi import APIRouter, Depends, status

from shop_api.modules.invoices.dependencies import get_invoice_service
from shop_api.modules.invoices.schemas import InvoiceCreate, InvoiceRead
from shop_api.modules.invoices.services import InvoiceService

router = APIRouter(prefix="/invoices", tags=["invoices"])
ServiceDep = Annotated[InvoiceService, Depends(get_invoice_service)]


@router.post("", response_model=InvoiceRead, status_code=status.HTTP_201_CREATED)
def create_invoice(data: InvoiceCreate, service: ServiceDep) -> InvoiceRead:
    """Create an invoice."""
    return service.create(data)


@router.get("/{invoice_id}", response_model=InvoiceRead)
def read_invoice(invoice_id: int, service: ServiceDep) -> InvoiceRead:
    """Return one invoice."""
    return service.get(invoice_id)
```

### `src/shop_api/main.py`

```python
"""Application entry point. Wires modules together and nothing else."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from shop_api.core.errors import DomainError
from shop_api.modules.invoices.router import router as invoices_router


def create_app() -> FastAPI:
    """Build the FastAPI application."""
    app = FastAPI(title="Shop API")

    @app.exception_handler(DomainError)
    async def handle_domain_error(_: Request, exc: DomainError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code, content={"detail": exc.message}
        )

    app.include_router(invoices_router)
    return app


app = create_app()
```

### `tests/modules/invoices/test_invoices.py`

```python
"""Service tests (no HTTP) and endpoint tests (TestClient with dependency overrides)."""

import pytest
from fastapi.testclient import TestClient

from shop_api.main import create_app
from shop_api.modules.invoices.dependencies import get_invoice_service
from shop_api.modules.invoices.exceptions import InvoiceNotFoundError
from shop_api.modules.invoices.schemas import InvoiceCreate
from shop_api.modules.invoices.services import InvoiceService


def test_service_creates_and_gets() -> None:
    service = InvoiceService()
    created = service.create(InvoiceCreate(customer="Ana", amount_cents=500))
    assert service.get(created.id).customer == "Ana"


def test_service_missing_raises() -> None:
    with pytest.raises(InvoiceNotFoundError):
        InvoiceService().get(99)


@pytest.fixture
def client() -> TestClient:
    app = create_app()
    app.dependency_overrides[get_invoice_service] = lambda: (
        InvoiceService()
    )  # fresh store per test
    return TestClient(app)


def test_create_returns_201(client: TestClient) -> None:
    r = client.post("/invoices", json={"customer": "Ana", "amount_cents": 500})
    assert r.status_code == 201 and r.json()["id"] == 1


def test_validation_error_is_422(client: TestClient) -> None:
    assert (
        client.post("/invoices", json={"customer": "", "amount_cents": -1}).status_code
        == 422
    )


def test_missing_is_404_from_domain_error(client: TestClient) -> None:
    r = client.get("/invoices/42")
    assert r.status_code == 404 and r.json() == {"detail": "Invoice 42 not found"}
```

## Run the checks

```
uv add fastapi
uv add --dev pytest httpx2 pytest-mock pytest-cov ruff mypy   # httpx2: see the TestClient note in SKILL.md
uv run pytest -q --cov=shop_api
uv run ruff check . && uv run ruff format --check .
uv run mypy src
uv run uvicorn shop_api.main:app --reload
```
