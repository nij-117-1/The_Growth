# Python guide for splitting and standardising

Python detail for the two modes in `SKILL.md`. Its hard rules, baseline, and output format apply.

## Splitting files

### Discover first
- Find the package root, import style (absolute or relative), and existing layout (`core`, `models`, `services`, `utils`, or something else). Reuse it.
- Find every reference to the file: imports, `mock.patch("pkg.module.name")` strings in tests, entry points in `pyproject.toml` (`pkg.module:func`), logging or settings dictionaries, task or plugin registries, Alembic or Django settings, pickled objects, and docs.

### Steps
1. **Map** every top-level class, function, constant, and import, with their dependencies.
2. **Group by responsibility** (for example constants and settings, data models and schemas, business logic, helpers). Use the project's existing directories.
3. **Move in dependency order**, leaf helpers first. Keep the import graph acyclic. For a cycle: extract the shared part into a third module, import inside a function only as a last resort, and use `from __future__ import annotations` with `if TYPE_CHECKING:` for type-only imports.
4. **Keep the entry point slim:** `main.py` or the CLI module only wires things and holds the `if __name__ == "__main__":` block.
5. **Preserve the public API** (below).
6. **Fix test patch targets** (below).
7. **Verify:** tests, type check, linter, plus `python -c "import <package>"` and an import of each new module on its own to catch cycles and missing imports.

### Preserve the public API
Turn the old file into a thin shim, or re-export from the package `__init__.py`:
```python
"""Compatibility shim: the code moved to pkg.services.fetcher."""

from pkg.services.fetcher import fetch, report

__all__ = ["fetch", "report"]
```
Keep the shim until you know no outside code imports the old path. A shim for an internal-only module can be removed in a later, separate change.

### The `mock.patch` trap
Tests that patch a name must patch **where it is looked up**. After a split, `mock.patch("pkg.service.fetch")` still imports fine through the shim but no longer affects `report()`, because `report()` now looks `fetch` up in `pkg.services.fetcher`. The test then passes or fails for the wrong reason. Update patch targets to the module that uses the name (`"pkg.services.fetcher.fetch"`), and run the tests to prove each patched test still takes effect.

### Other checks
- `__all__` lists, `__init__.py` side effects, and import order that other modules depend on.
- Pydantic or dataclass forward references: after moving models, confirm they still resolve (`Model.model_rebuild()` if needed).
- Module-level state (singletons, caches, registries, `logging.getLogger(__name__)`): the logger name changes with the module. Keep logger names stable if log routing depends on them.
- Relative-path assumptions (`Path(__file__).parent`) when a file moves to a different directory.
- Package data, entry points, and build configuration if the layout changes.

### Rules
- Absolute imports (`from pkg.services.parser import parse_record`) unless the project uses relative imports.
- Each new file keeps its type hints and docstrings as they were; do not strip or add them here.
- Do not create a module for a single trivial function. Group small related helpers.
- Do not leave dead code behind in the old file.

## Standardising code

### Discover first
- Read `pyproject.toml`, `setup.cfg`, `tox.ini`, `.pre-commit-config.yaml`, and CI files for the current tools, versions, and commands.
- Check the Python version (`requires-python`) and whether the project uses `uv`, `pip`, or `poetry`. Use its package manager.
- Find legacy areas versus new code so you can stage adoption.

### Standards
1. **Formatting and lint:** `ruff format` and `ruff check` (PEP 8, import order, common bugs).
2. **Type hints:** every function signature and public variable. Run `mypy` or `pyright`. Avoid `Any` unless unavoidable.
3. **Docstrings:** every public module, class, and function in Google style with `Args`, `Returns`, and `Raises` where applicable.
4. **Logging:** in library and service code, `logging.getLogger(__name__)` with lazy formatting (`logger.info("x=%s", x)`), not `print` and not f-strings in log calls.
5. **Specific exceptions:** no bare `except:` and no blind `except Exception:` without re-raising or logging with context.
6. **Structured data:** Pydantic models or dataclasses instead of loose dicts for data that crosses function boundaries.
7. **Imports:** absolute, sorted by ruff, no unused or wildcard imports.
8. **No mutable default arguments.** Use `None` and create the value inside the function.
9. **Naming:** `snake_case` functions and variables, `PascalCase` classes, `UPPER_CASE` constants.

### Tooling with uv
```
uv add --dev ruff mypy pytest
uv run ruff format .
uv run ruff check --fix .
uv run mypy src
uv run pytest -q
```
Without uv, run the same tools through the project's own environment.

#### New or clean projects (tested configuration)
```toml
[tool.ruff]
line-length = 88
target-version = "py312"          # match requires-python

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "D", "T20", "G", "BLE"]
ignore = ["D100", "D104", "D107"]  # module, package, and __init__ docstrings are optional

[tool.ruff.lint.pydocstyle]
convention = "google"             # required: without it the D rules conflict and flag valid Google docstrings

[tool.ruff.lint.per-file-ignores]
"tests/**" = ["D"]
# "scripts/**" = ["T20"]          # command-line scripts whose stdout is the product

[tool.mypy]
strict = true
# plugins = ["pydantic.mypy"]     # when the project uses Pydantic
```
Selecting the `D` rules without `convention = "google"` makes ruff print "incompatible rules" warnings and flag correct Google-style docstrings; `--fix` would then rewrite them.

#### Legacy code: staged adoption
Strict rules across a legacy tree produce a diff nobody can review. Apply the strict config to new and changed code and ratchet the rest:
```toml
[tool.ruff.lint.per-file-ignores]
"src/app/legacy/**" = ["D"]        # raise coverage directory by directory

[[tool.mypy.overrides]]
module = "app.legacy.*"
ignore_errors = true
```
`ruff check --add-noqa` records existing violations as `noqa` comments if the team wants a hard baseline, but it edits many lines, so do that in its own change and only with agreement. Shrink the ignored set as areas are cleaned up.

### Procedure
1. **Baseline:** record test, lint, and type-check results.
2. **Automatic fixes:** `ruff format`, then `ruff check --fix` (safe fixes only; review anything marked unsafe). Review the diff.
3. **Manual fixes:** type hints, docstrings, logging, specific exceptions, models.
4. **Verify:** tests and type check match the baseline, and ruff is clean for the in-scope files.
5. **Report:** changes by category, items flagged, and commands run.
