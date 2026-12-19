# Multimodal inputs (image, audio, file)

Use this when a signature takes or returns media. Declaration syntax is in the main skill file.

## 9. Multimodal Inputs

Multimodal fields are declared in the signature like any other field, with the media type. Pass the media as an object in `forward()`.

| Type | Declare | Value you pass |
|---|---|---|
| Image | `photo:image` | `{ mimeType: 'image/png', data: '<base64>' }`, optional `details: 'low' \| 'high' \| 'auto'` |
| Audio | `recording:audio` | `{ data: '<base64>', format: 'wav' }` (also `mimeType`, `sampleRate`, `channels`) |
| File | `document:file` | `{ mimeType: 'application/pdf', data: '<base64>', filename: 'doc.pdf' }`, or `fileUri` instead of `data` |

Fluent form:

```typescript
import { f } from '@ax-llm/ax';

const productScan = f()
  .description('Describe a product from its photo and any attached spec sheet.')
  .input('productPhoto', f.image('Photo of the product'))
  .input('specSheet', f.file('Optional spec sheet PDF').optional())
  .input('question', f.string('What the user wants to know').optional())
  .output('productDescription', f.string('Short description of what is shown'))
  .output('detectedObjects', f.string('Objects visible in the photo').array())
  .build();
```

Usage:

```typescript
import { readFileSync } from 'node:fs';
import { ai, ax } from '@ax-llm/ax';

const llm = ai({ name: 'openai', apiKey: process.env.OPENAI_APIKEY! });
const scan = ax(productScan);

const photo = readFileSync('./shoe.png').toString('base64');

const result = await scan.forward(llm, {
  productPhoto: { mimeType: 'image/png', data: photo },
  question: 'Is this waterproof?',
});
```

String form for the same idea:

```typescript
const scan = ax('productPhoto:image, question?:string -> productDescription:string, detectedObjects:string[]');
```

Rules for multimodal:
- Image and file fields are top-level inputs only. They cannot sit inside `object{...}`.
- Audio can be a top-level input, and a single top-level output (`speech:audio`) produces spoken output. Media arrays are supported for inputs only.
- Pass `data` as base64 (no `data:` URL prefix). Set `mimeType` correctly.
- Use `cache: true` (`.cache()`, or `(cache)` in the string form) on large media that repeats across calls, such as a shared document.
- Not every model accepts every media type. Check the provider's model capabilities before you rely on a type. Ax lists image support for OpenAI, Gemini, and Anthropic. Test with one real call first.
- When a signature has an audio output, the model writes the script and Ax synthesizes the speech. Pass `speech: { speak: { voice: 'alloy', format: 'mp3' } }` as a call option and read `result.speech.data`.
