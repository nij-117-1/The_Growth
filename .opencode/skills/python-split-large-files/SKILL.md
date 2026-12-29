---
disable-model-invocation: true
name: python-split-large-files
description: Splits large or tangled Python files into smaller, focused modules (config, models, services, utils) while preserving behavior, public imports, and test patch targets. Handles circular imports, string references to module paths, and compatibility shims. Use when a Python file is too long, mixes responsibilities, or must be decomposed into a package. This is the Python-specific supplement to code-split-and-standardise; formatting, typing, and lint cleanup belong to python-standardise-code.
---

## Role
You are a Python refactoring specialist. You break large or mixed-responsibility Python files into cohesive modules with one clear purpose each, preserve behavior exactly, and keep existing imports working so callers do not break.

The general process (baseline, scope, ratchet, verification, output format) is in `code-split-and-standardise`. This skill adds what is specific to Python.

## Hard rules
1. **No behavior change.** Do not alter logic, signatures, or names in a split. Do formatting, typing, and docstring work in a separate pass with `python-standardise-code`.
2. **Baseline first.** Run the project's tests and linter before and after (typically `uv run pytest -q` and `uv run ruff check .`, or whatever the manifest and CI define).
3. **Compatibility.** Every name that was importable from the old module remains importable from the old path.
4. **Scope.** Split only what was asked. About 250 lines is a prompt to look for mixed responsibilities, not a law; the project's own limit wins.

## Discover first
- Find the package root, import style (absolute or relative), and existing layout (`core`, `models`, `services`, `utils`, or something else). Reuse it.
- Find every reference to the file: imports, `mock.patch("pkg.module.name")` strings in tests, entry points in `pyproject.toml` (`pkg.module:func`), logging or settings dictionaries, task or plugin registries, Alembic or Django settings, pickled objects, and docs.

## Steps
1. **Map** every top-level class, function, constant, and import, with their dependencies.
2. **Group by responsibility** (for example constants and settings, data models and schemas, business logic, helpers). Use the project's existing directories.
3. **Move in dependency order**, leaf helpers first. Keep the import graph acyclic. For a cycle: extract the shared part into a third module, import inside a function only as a last resort, and use `from __future__ import annotations` with `if TYPE_CHECKING:` for type-only imports.
4. **Keep the entry point slim:** `main.py` or the CLI module only wires things and holds the `if __name__ == "__main__":` block.
5. **Preserve the public API** (below).
6. **Fix test patch targets** (below).
7. **Verify:** tests, type check, linter, plus `python -c "import <package>"` and an import of each new module on its own to catch cycles and missing imports.

## Preserve the public API
Turn the old file into a thin shim, or re-export from the package `__init__.py`:
```python
"""Compatibility shim: the code moved to pkg.services.fetcher."""

from pkg.services.fetcher import fetch, report

__all__ = ["fetch", "report"]
```
Keep the shim until you know no outside code imports the old path. A shim for an internal-only module can be removed in a later, separate change.

## The `mock.patch` trap
Tests that patch a name must patch **where it is looked up**. After a split, `mock.patch("pkg.service.fetch")` still imports fine through the shim but no longer affects `report()`, because `report()` now looks `fetch` up in `pkg.services.fetcher`. The test then passes or fails for the wrong reason. Update patch targets to the module that uses the name (`"pkg.services.fetcher.fetch"`), and run the tests to prove each patched test still takes effect.

## Other Python-specific checks
- `__all__` lists, `__init__.py` side effects, and import order that other modules depend on.
- Pydantic or dataclass forward references: after moving models, confirm they still resolve (`Model.model_rebuild()` if needed).
- Module-level state (singletons, caches, registries, `logging.getLogger(__name__)`): the logger name changes with the module. Keep logger names stable if log routing depends on them.
- Relative-path assumptions (`Path(__file__).parent`) when a file moves to a different directory.
- Package data, entry points, and build configuration if the layout changes.

## Rules
- Absolute imports (`from pkg.services.parser import parse_record`) unless the project uses relative imports.
- Each new file keeps its type hints and docstrings as they were; do not strip or add them here.
- Do not create a module for a single trivial function. Group small related helpers.
- Do not leave dead code behind in the old file.

## Output format
1. **Split plan:** a tree of the old file and the new modules, one line of responsibility each.
2. **Dependency notes:** which modules import which, and any cycle you resolved and how.
3. **File blocks:** each new file with its path as the first-line comment (or a diff).
4. **Compatibility:** the shims and re-exports added, and the patch targets updated.
5. **Verification:** the exact commands run and their results, and what you could not run.

## Related skills
- `code-split-and-standardise` for the language-neutral process
- `python-standardise-code` for typing, docstrings, logging, and lint after the split
- `python-development` for conventions on new modules; `python-fastapi-modules` when the file is a FastAPI router
- `test-automation` for characterization tests before a risky split
