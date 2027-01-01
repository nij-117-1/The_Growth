# Overheard: architecture

## The parts

Pages and layout

- **Route page** (`webui/src/app/(authenticated)/linguistic/overheard/page.tsx`): a server component. It sets the metadata title "Overheard | Linguistic", sets the page title, and renders the client page.
- **Language area layout** (`webui/src/app/(authenticated)/linguistic/layout.tsx`): a server component shared by all Language pages. It loads the learner's chosen language pair and passes it to the page through a provider. It also renders the AI assistant panel, which is not part of this app.

Components (all in `webui/src/features/linguistic/overheard/components/`)

- **OverheardPage.tsx** (client): the page. It owns the form, the saved result, the visit tally, and the choice of whether the result or the example is shown.
- **OverheardPlayer.tsx** (client): shows one scene. It holds the listen buttons, the question, the answer reveal, the key phrase, and "Hear another". It records each answer.
- **ChoiceQuestion.tsx** (client): one multiple-choice question. It checks the pick against the saved answer in the browser.
- **PlaceChips.tsx** (client): the place picker, drawn as one tap-able chip per place.

Server action

- **generate.ts** (`webui/src/features/linguistic/overheard/actions/generate.ts`): one server action, `generateOverheardAction`. It resolves "Any place" to a real place, calls the engine, builds the options, and returns the result.

Pure rules (no server or browser calls)

- **schema.ts**: the form schema (`OverheardFormSchema`), the model output schema (`overheardOutputSchema`), and the saved result schema (`OverheardResultSchema`).
- **choice.ts**: builds the four-or-fewer options, removes duplicates, and shuffles them.
- **tally.ts**: counts right answers in the current visit. It is not stored.

Shared code used by this app

- **shared/places.ts**: the twelve places (id, title, and what the learner can do there).
- **shared/run.ts** (server only): the engine wrapper. It reads the chosen pair, level and goal, adds them to the model input, calls the model, and turns errors into messages.
- **shared/result.ts**: the result type that the engine returns (success with data, or failure with a message).
- **Explainer shell** (`webui/src/features/learning/explainer/`): `ExplainerPageShell` (layout, phone pages, "Stop waiting"), `FormActions` (the submit button, the error alert, the note), `useToolRequest` (runs the action and keeps the error), and `usePersistedForm` (saves the form and last result).
- **Language profiles** (`webui/src/features/linguistic/language-profiles/`): `ToolLanguagePair` shows the pair bar and `useToolLanguagePair` gives the chosen flag.
- **Learner memory** (`webui/src/features/linguistic/memory/`): `actions.ts` (server actions `recordPracticeAction` and `recordMistakeAction`), `store.ts` (server only; writes), `memory.ts` (pure rules and limits), `types.ts` (schemas).
- **My Words** (`webui/src/features/linguistic/words/`): `components/SaveWordButton.tsx` (the Save word button), `actions/words.ts`, `lib/words-store.ts` (server only), `lib/words.ts` (pure rules).
- **Voice** (`webui/src/features/voice/`): `components/ListenButton.tsx` (the play control), `lib/speaker.ts` (browser speech or the app's voice route), `lib/speech-lang.ts` (turns a language name into a speech tag).
- **Empty state**: `webui/src/features/common/components/states.tsx` (`EmptyState`).

## Server and browser split

- **On the server**: the generate action, the engine wrapper (`run.ts`), the pair lookup, the model call, the learner memory writes, and the My Words writes. The model call is never made from the browser.
- **In the browser**: the form, the player, the listen buttons, the answer check, the visit tally, and the saved draft.
- **Why it matters**: the browser never sends the language pair, level, or goal. The server takes them from the saved profile. The browser sends only the place setting. The answer check, however, runs in the browser against the saved result, so it is not a secure check (see the README open questions).

## Request path

Generate a scene

```
Start listening (browser form)
  → generateOverheardAction (server action) checks the place setting against the allowed values
  → resolveChoice turns "Any place" into one real place
  → getEnginePair reads the saved pair, level and goal for this user
  → runEngine sends the instructions, the place, a random seed, and the pair to the model (one forced tool call)
  → runStructured checks the reply against the model schema, retrying once on failure
  → buildChoice makes the options (the correct one plus up to three wrong ones, shuffled)
  → the result goes back to the browser and is saved as the last result
  → the player shows the scene, with the words still hidden
```

Answer a question

```
Pick an option (browser)
  → the pick is compared with the saved answer in the browser
  → the words, translation and key phrase are shown
  → recordPracticeAction (server action) adds a practice entry
  → on a wrong pick, recordMistakeAction (server action) adds a mistake, and the key phrase goes to My Words
  → if either save fails, a toast says "Your progress could not be saved."
```

Save a key phrase

```
Save word (browser button)
  → addWordsAction (server action) adds the phrase to My Words with source "engine"
  → the button changes to "Saved" and links to My Words
```

## Connections to other apps

- **Language pair and profiles**: read from the Language area's saved profile. Changing the pair changes which result is shown (see `data.md`).
- **Learner memory**: writes practice and mistake records. The memory view reads them (that view is not documented here).
- **My Words**: receives the key phrase on a wrong answer and when the learner clicks Save word. Later review reads it. See [../my-words/README.md](../my-words/README.md).
- **Activity log**: each answer calls `logDone` with the label "Overheard". See [../../organise/practice-log/README.md](../../organise/practice-log/README.md).
- **Voice**: the listen buttons use the same speech control as other Language tools.
- **Platform architecture**: [../../../webui/architecture.md](../../../webui/architecture.md).

## AI and external calls

What runs on the server

- One model call per scene, made by the engine. The model is asked to answer with one forced tool call named `write_listening_practice`, and the reply is checked against the schema. The call uses a temperature of 0.8.
- The instructions ask for short, natural, polite everyday language that fits the learner's level. They ask for exactly one right answer and wrong answers that depend on understanding the words.

What user data is sent to the model

- The native language, the target language, the CEFR level (A1 by default when not set), and the learner's goal (free text; "Everyday life" when empty).
- The chosen place (its title and what the learner can do there), and a random seed.
- The learner's name and account details are not sent by this app's code. The goal is free text the learner typed, so it may contain personal detail.

What comes back

- The scene lines (speaker, target-language text, romanised reading, translation), the question, the correct action, two or more wrong actions (the prompt asks for three; the schema enforces two), the key phrase with reading and meaning, and an explanation.

What the person sees on failure

- Model or validation failure: the error message is shown above the Start button, in an alert. Readable messages pass through (for example "The model wrote an unusable question. Please try again."). Other failures show "Something went wrong. Please try again."
- When a run fails on a phone, the learner stays on the form page so the message sits next to the button.

Speech

- With browser speech (the default), the scene is read by the browser. No data leaves the device for this.
- With the server voice on, the spoken text is sent to the app's own route `/api/voice/speak`. What that route does next was not read.

Privacy note: eu-compliance-review applies. The page sends the learner's goal and language details to an AI model, and it stores practice and mistake records per user. See [requirements.md](requirements.md) for the non-functional notes.
