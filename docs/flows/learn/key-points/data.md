# Key Points: data

## Stored records

### 1. The saved map (in this browser)

- Name: `learning.explainer.atozpointer.v1` (browser local storage, managed by the shared persisted-form hook). Inside a session the same data is kept in the person's session instead; the draft status line says which ("Saved to your account", "Saved on this device only", or "Draft saved locally").
- Owner key: none on the server. The record belongs to the browser or the session.
- Write frequency: each new map, each detail loaded, each tick or untick, each reset or clear.
- Limit: the concept and topic lengths are limited by the request schema; the number of points is set by the model (six to ten in the instruction). No cap on saved maps was found.
- Holds: the form values, the last map, and the result of the last request.

Fields of the saved map (type `KeyPointsState`, from `webui/src/features/learning/key-points/types.ts` and `explainer/types`):

- `topic`: text, 1 to 200 characters, required. The topic the map is about. Set by the person.
- `expertise_level`: text, 1 to 100 characters, required. The level chosen. Set by the person. The defaults are "beginner" in the form.
- `explanation_style`: text, 1 to 100 characters, required. The style chosen. Random is resolved to one real style before the request, and the resolved style is saved.
- `summary`: text. Two or three sentences overviewing the topic. Set by the model.
- `knowledge_roadmap`: a list of main points, at least one. Each point has:
  - `concept`: text. The point's name. Set by the model.
  - `main_point`: text. One sentence about the point. Set by the model.
  - `detail`: an object or empty. Set when the person opens the point. Holds `detailed_explanation` (text, about 300 to 400 words, Markdown) and `practical_example` (text). Set by the model.
  - `understood`: true or false, optional. Set by the person with "I get this". Older saves do not have it.

Form fields (from `AtoZRequestSchema`):

- `topic`: text, 1 to 200 characters. Label "Topic".
- `expertise_level`: one of the choices or a custom value, 1 to 100 characters. Label "Expertise Level".
- `explanation_style`: one of the choices or a custom value, 1 to 100 characters. Label "Explanation Style".

Example record (made-up values, labelled Example):

```
Example saved map
  topic: "Photosynthesis basics"
  expertise_level: "beginner"
  explanation_style: "practical"
  summary: "Plants turn light, water and air into sugar and oxygen. The steps run in two linked stages."
  knowledge_roadmap:
    - concept: "Light capture"
      main_point: "Chlorophyll absorbs light energy."
      detail: null
      understood: true
    - concept: "Water splitting"
      main_point: "Light energy splits water into oxygen and hydrogen."
      detail: { detailed_explanation: "...", practical_example: "..." }
      understood: false
```

### 2. Sessions (shared)

- This app's saved sessions use the shared session store with the tool id `learning.key-points`. The store is the shared one in `features/sessions`; its format was not read.

## Lifecycle

- Created: when the first map is made. A new map replaces the old one (after the confirmation when there is progress).
- Changed: each detail load, each tick, each untick, and each reset.
- Deleted: "Clear saved draft" removes the saved draft. "Reset to defaults" resets the form and the map to the defaults. A new map replaces the old one.
- Exported: "Copy" and "Download" write the map as Markdown. Nothing is stored on the server.
- Old records: a saved value that does not have the map shape (for example a one-shot draft from an older version) is ignored and the empty state shows. Points without `understood` count as not yet ticked.

## Links to other apps' data

- None. The app does not read or write other apps' records.
