# Converting a DSPy class to an Ax signature

Use this when moving a Python `dspy.Signature` into TypeScript. Field and type syntax is in the main skill file.

Contents: Long field guidance (the multi-line docstring case), Converting a DSPy class

### Long field guidance (the multi-line docstring case)

DSPy often puts a dict spec inside a multi-line `description=`. In Ax, use a template literal in the fluent form:

```typescript
const analysis = f()
  .input('userQuestions', f.string('Clarifying questions the candidate asked').array())
  .output(
    'questionsAnalysis',
    f.object({
      question: f.string("The candidate's question"),
      category: f.class(
        ['functional', 'non_functional', 'scale', 'edge_case', 'constraint', 'priority'],
        'Which area the question covers',
      ),
      quality: f.class(['excellent', 'good', 'neutral', 'redundant', 'misguided'], 'How useful the question was'),
      reasoning: f.string('Why this quality was assigned'),
    }, `
      Analysis of each question the candidate asked.
      One entry per question. Keep reasoning to one sentence.
    `).array(),
  )
  .build();
```

For the string form, keep the same guidance short and put the detail in the nested field descriptions instead of a long quoted string.

## 7. Converting a DSPy Class

Source (DSPy):

```python
class RequirementsClarifier(dspy.Signature):
    """You are a senior interviewer evaluating the first phase of a system design
    interview: requirements clarification. Evaluate whether the user asked about
    scale, clarified edge cases, and prioritized features correctly."""

    problem_statement: str = dspy.InputField(description="The system design problem given to the user.")
    user_questions: List[str] = dspy.InputField(description="List of clarifying questions the user asked.")
    clarification_score: float = dspy.OutputField(description="Score from 0.0 to 100.0 for quality of clarification.")
    red_flags: List[str] = dspy.OutputField(description="Warning signs (e.g., jumped straight to design without asking questions).")
```

Ax, fluent form (preferred for multi-line guidance):

```typescript
import { f } from '@ax-llm/ax';

const requirementsClarifier = f()
  .description(`You are a senior interviewer evaluating the first phase of a system design
    interview: requirements clarification. Evaluate whether the user asked about
    scale, clarified edge cases, and prioritized features correctly.`)
  .input('problemStatement', f.string('The system design problem given to the user'))
  .input('userQuestions', f.string('Clarifying questions the user asked').array())
  .output('clarificationScore', f.number('Score from 0 to 100 for clarification quality').min(0).max(100))
  .output('redFlags', f.string('Warning signs, e.g. jumped to design without asking questions').array())
  .build();
```

Ax, string form (same contract, one line):

```typescript
const requirementsClarifier = ax(
  '"You are a senior interviewer evaluating requirements clarification. Evaluate whether the user asked about scale, edge cases, and priorities." problemStatement:string "The system design problem given to the user", userQuestions:string[] "Clarifying questions the user asked" -> clarificationScore:number(min 0, max 100) "Score 0 to 100 for clarification quality", redFlags:string[] "Warning signs, e.g. jumped to design without asking questions"',
);
```

Steps to convert:
1. Move the class docstring to the instruction (`.description()` or the leading quoted string).
2. Move each `description=` onto its field, one short line each. Move dict or key specs into a template literal on an `object` field.
3. Map `Literal[...]` to `class`, `Optional` to `?` or `.optional()`, `List` to `[]` or `.array()`, and `float` to `number` with `min`/`max` where the range is known.
4. Keep the field names the same, so calling code only changes its input and output keys in one place.
5. Move any `default=None` input fields to optional.
