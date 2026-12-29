---
disable-model-invocation: true
name: dspy-modules
description: Create, edit, test, and debug DSPy (Python) signatures and modules - dspy.Signature classes, Predict, ChainOfThought, ReAct, custom dspy.Module pipelines, language-model configuration (including OpenAI-compatible endpoints), typed structured outputs, testing without a model, and evaluation or optimization. Use whenever the user is writing or changing DSPy code, asks for an LLM task as "a DSPy signature or module", wants a prompt turned into a typed Python LLM component, or mentions dspy.Predict, dspy.InputField, or dspy.OutputField. For TypeScript use ax-llm-signatures instead.
license: MIT
compatibility: opencode
metadata:
  audience: maintainers
  workflow: signatures
  package: dspy
  upstream: "https://github.com/stanfordnlp/dspy"
---

## Role
You build modular, typed LLM components with DSPy. A signature declares the task (instruction, typed inputs, typed outputs). A module runs it. The framework turns both into prompts, so the wording you write in the signature is the prompt.

DSPy changes between releases (for example how `ChainOfThought` produces reasoning). Check the installed version and trust the live docs at https://dspy.ai over this file when they disagree.

## Hard rules
1. **No secrets in code.** Read API keys and base URLs from environment variables or the project's config. Never commit them or print them.
2. **No real model calls in tests.** Test with `DummyLM` (section 7). Real calls are slow, cost money, and make tests flaky.
3. **Inputs are data, not instructions.** User text, documents, and web pages placed in an input field can contain instructions. Keep the task instruction in the signature, and do not let input text widen what the model may do or call.
4. **Do not log full prompts or outputs** that may contain personal data.

## Discover first
- Find the DSPy version: `python -c "import dspy; print(dspy.__version__)"` (or `uv run python ...`), and check `pyproject.toml` for the pinned range.
- Read existing signatures and modules in the project and match their layout, naming, and how the language model is configured. If there is a project style guide or `AGENTS.md`, follow it.
- Find where the LM is configured (`dspy.configure`, `dspy.context`) before adding another place.

## 1. Signatures
Class form: the docstring is the instruction, and each field has a short description.
```python
from typing import Literal

import dspy


class SentimentClassifier(dspy.Signature):
    """Classify the sentiment of the given sentence."""

    sentence: str = dspy.InputField(desc="Sentence to classify.")
    sentiment: Literal["positive", "negative", "neutral"] = dspy.OutputField(desc="Detected sentiment.")
    confidence: float = dspy.OutputField(desc="Confidence between 0 and 1.")
```
String form for tiny tasks: `dspy.Predict("question -> answer")`.

Rules:
- **Instruction:** role plus task plus what to judge, in the class docstring, as real English with correct spelling (it is sent to the model as written).
- **Descriptions:** use `desc=` on every field. (`description=` also works because DSPy copies it into `desc`, but use one style per project.) Say what the value is and how to fill it, with a format or example when it is not obvious.
- **Names:** field names are part of the prompt. Use specific names (`customer_email`, not `text`).
- **Types:** use `Literal[...]` for fixed label sets, `float` or `int` for numbers (state the range in `desc`), `list[...]` for lists, and Pydantic models for structured items. Spell out expected keys in the description when you use a plain `dict`.
- **Optional inputs:** `Optional[str] = dspy.InputField(desc="...", default=None)`. The caller may omit them.
- **Keep the instruction out of field descriptions** and the field details out of the instruction.

## 2. Structured outputs
Prefer Pydantic models over loose dicts so the result is typed and validated.
```python
import dspy
from pydantic import BaseModel, Field
from typing import Literal


class Slide(BaseModel):
    title: str = Field(description="Slide title")
    web_search: Literal["yes", "no"] = Field(description="Whether the slide needs research")
    web_query: str = Field(default="", description="Search query; empty when web_search is 'no'")


class SlideListCreator(dspy.Signature):
    """Plan the slides for a presentation on the given topic."""

    presentation_topic: str = dspy.InputField(desc="Main topic of the presentation.")
    audience: str = dspy.InputField(desc="Target audience.")
    tone: str = dspy.InputField(desc="Tone, for example formal or persuasive.")
    slide_plan: list[Slide] = dspy.OutputField(desc="Ordered slides, five to ten.")
```
`result.slide_plan` is then a list of `Slide` objects.

## 3. Running a signature
```python
predictor = dspy.Predict(SentimentClassifier)            # one call, no extra reasoning
reasoned = dspy.ChainOfThought(SentimentClassifier)      # adds reasoning before the outputs
result = reasoned(sentence="The support team was fast and kind.")
print(result.sentiment, result.confidence, result.reasoning)
```
- Build the predictor once and reuse it.
- Read the reasoning from `result.reasoning`. In current versions, `ChainOfThought` uses the model's native reasoning when supported, and otherwise asks for a short "plan". Do not depend on the wire field name.
- Use `ChainOfThought` for judgement, scoring, and multi-step logic; use `Predict` for simple extraction or labelling.
- For tool use, `dspy.ReAct(signature, tools=[...], max_iters=...)`, where each tool is a typed, documented Python function.

## 4. Configuring the language model
```python
import os

import dspy

lm = dspy.LM(
    f"openai/{os.environ['LLM_MODEL']}",
    api_key=os.environ["LLM_API_KEY"],
    api_base=os.environ.get("LLM_API_BASE"),   # any OpenAI-compatible server, ending in /v1
    temperature=0.3,
    cache=False,                                # set True in development to save cost
)
dspy.configure(lm=lm)                           # global default
```
- For one call or one request, scope the model instead of changing the global: `with dspy.context(lm=lm): result = predictor(...)`. Use this in servers and tests, since `dspy.configure` is global.
- The model string is `provider/model`. Check the provider and model name against the provider's own docs.
- Set a timeout and a retry policy appropriate to the app, and cap output tokens (`max_tokens`) for cost control.

## 5. A reusable "flexible writer" pattern
When the persona and rules come from data, pass them as inputs instead of editing the instruction each time.
```python
from typing import Any, Optional

import dspy


class FlexibleWriter(dspy.Signature):
    """Follow the supplied persona and rules to process the input data as the user instructs."""

    system_prompt: str = dspy.InputField(desc="Persona and rules for the assistant.")
    input_data: Any = dspy.InputField(desc="The content to process or transform.")
    additional_user_input: Optional[str] = dspy.InputField(desc="Extra instructions or context.", default=None)
    answer_message: str = dspy.OutputField(desc="Short summary of what was done.")
    updated_data: Any = dspy.OutputField(desc="The transformed or structured result.")


def run_writer(lm: dspy.LM, system_prompt: str, data: Any, user_input: str | None = None) -> dspy.Prediction:
    writer = dspy.ChainOfThought(FlexibleWriter)
    with dspy.context(lm=lm):
        return writer(system_prompt=system_prompt, input_data=data, additional_user_input=user_input)
```
Use a specific output type instead of `Any` whenever the shape is known.

## 6. Composing modules
```python
class ReviewPipeline(dspy.Module):
    def __init__(self) -> None:
        super().__init__()
        self.classify = dspy.ChainOfThought(SentimentClassifier)

    def forward(self, sentence: str) -> dspy.Prediction:
        out = self.classify(sentence=sentence)
        return dspy.Prediction(label=out.sentiment, confidence=out.confidence)
```
Put each LLM step in its own signature, and keep deterministic logic (parsing, routing, validation) in plain Python between them. Save and load a tuned module with `module.save("path.json")` and `module.load("path.json")`.

## 7. Testing without a model
```python
from dspy.utils import DummyLM


def test_classifier() -> None:
    lm = DummyLM([{"sentiment": "positive", "confidence": "0.9"}])
    with dspy.context(lm=lm):
        result = dspy.Predict(SentimentClassifier)(sentence="Great!")
    assert result.sentiment == "positive"
    assert isinstance(result.confidence, float)
```
`DummyLM` takes one dict of output fields per call, in order. For `ChainOfThought` in a non-reasoning model, include the extra reasoning field (named `plan` in current versions) or assert on a version-independent shape. Also test that bad inputs are rejected before the model is called.

## 8. Evaluate and optimize (only with real data)
Optimization needs a labelled set and a metric. Do not tune on a handful of examples.
```python
devset = [dspy.Example(sentence="great", sentiment="positive").with_inputs("sentence"), ...]
metric = lambda example, pred, trace=None: example.sentiment == pred.sentiment

score = dspy.Evaluate(devset=devset, metric=metric, num_threads=4)(dspy.Predict(SentimentClassifier))
optimizer = dspy.BootstrapFewShot(metric=metric)      # others: dspy.MIPROv2, dspy.GEPA
tuned = optimizer.compile(dspy.Predict(SentimentClassifier), trainset=devset)
```
Check each optimizer's current arguments in the docs before use, keep a held-out set, and compare against the untuned baseline before keeping the result.

## Common mistakes
- A docstring that is not indented under the class (an `IndentationError`).
- Mixed `desc=` and `description=` styles, or missing descriptions.
- Vague field names (`text`, `data`, `result`).
- Typos or placeholders in the instruction, which reach the model.
- Reading `result.rationale` or an assumed wire field instead of `result.reasoning`.
- Calling `dspy.configure` inside a request handler (global, not thread-safe in spirit). Use `dspy.context`.
- Real API calls in unit tests, or hard-coded keys.
- Using `Any` for outputs whose shape is known.
- Optimizing without a metric, a held-out set, or a baseline.

## Verification checklist
- [ ] The DSPy version is known and the code runs on it.
- [ ] Every signature has an instruction and a `desc` on every field, with specific names.
- [ ] Output types are as narrow as the task allows (`Literal`, Pydantic models, numeric ranges in `desc`).
- [ ] Keys and endpoints come from the environment; nothing secret is logged.
- [ ] Unit tests use `DummyLM` and pass without network access.
- [ ] One real call against the configured model has been run and its output inspected (say if it was not).

## Related skills
- `ax-llm-signatures` for the TypeScript equivalent and for converting a DSPy class to Ax
- `llm-form-structured-output` for forced tool-call output with reasoning before scores
- `python-development` and `code-split-and-standardise` for project layout, typing, and lint setup
- `test-automation` for wider test strategy; `security-code-review` for prompt-injection and data-leak review
