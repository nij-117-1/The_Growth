# Ingredients checker: design

## Layout

**Desktop (1366 by 768 and wider)**
- Two columns from the large breakpoint: the form on the left and the result on the right.
- The result is one card. The avoid block and the headline come first, then level and allergens, then risk factors and the summary, then the collapsed list of ingredients.

**Phone**
- One column: form, then result. The example button and submit sit under the fields.
- Buttons and fields are 44px tall. The result's toolbar buttons are 44px.
- The ingredients list is collapsed to keep the result short.

## Patterns

- **Headline bar**: one full-width line with an icon and a tone, placed at the top of the result.
- **Level chip**: rounded chip with the level and its description beside it.
- **Avoid block**: a bordered box in the destructive tint when matches are found, and a plain box when nothing matched.
- **Bullet lists**: risk factors, cautions and matches.
- **Chip list**: ingredients read, shown as small tags inside a collapsed panel.
- **Empty state**: a card with a title, a description and the example text.
- **Example button**: an outline button shown only while the text box is empty.

## Colour roles

- Primary action: "Analyze Ingredients" (filled).
- Avoid / warning: destructive border, tint and text for the avoid headline and the avoid block.
- Caution: a neutral bordered panel with foreground text.
- Neutral: a card with foreground text.
- Unknown: a dashed border with muted text.
- Level chips: red for level 1, orange for 2, yellow for 3, lime for 4, green for 5 (tint and text), each with a border.
- Muted text: hints, the reading notes and the allergen "none spotted" line.

Some of these colours are fixed values in the result component, not theme tokens (see the exception below).

## Type and spacing

- The headline is the largest text in the result (base size, semi-bold).
- Section titles are small and semi-bold.
- Spacing 20px between blocks in the result, 16px on phones.

## Interaction rules

- The check uses the model and runs only on a press.
- Opening the list of ingredients and the tone of the headline do not change data.
- The headline is built from the saved result, so a reload shows the same answer.
- Keyboard: all buttons and fields are reachable; the collapsed list uses a native details summary with a focus ring.
- Screen readers: errors are `role="alert"`; the result is read in order (headline first).
- Reduced motion: no motion except the spinner on the submit button.

## Differences from the project UI rules (`webui/AGENTS.md`)

- The result uses fixed red, orange, yellow, lime and green tints for the level chip, and fixed colours for the avoid and caution blocks, instead of only theme tokens. The project rule asks for theme tokens; the component gives no reason. Listed as an exception.
- The AI rules are met: the result is labelled as AI-generated on the related pages, the form says what goes to the model, the output is corrected by the "Not certain" section, and Regenerate is offered.
