import { beforeEach, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { isSpeechOutputSupported, listVoices, speakText, stopSpeaking } from "./browser-speech";
import { toSpeechParts } from "./parts";

// A fake Web Speech API. Utterances only finish when the test calls finish(), so nothing waits on a real voice.
class FakeUtterance {
  voice: unknown = null;
  rate = 0;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  constructor(public text: string) {}
}

type Synth = {
  spoken: FakeUtterance[];
  cancels: number;
  speak(u: FakeUtterance): void;
  cancel(): void;
  getVoices(): { voiceURI: string; name: string }[];
};

const VOICES = [
  { voiceURI: "voice-ava", name: "Ava" },
  { voiceURI: "voice-ben", name: "Ben" },
];

let synth: Synth;
const globals = globalThis as unknown as Record<string, unknown>;
const originalWindow = globals.window;
const originalUtterance = globals.SpeechSynthesisUtterance;

function installSpeech(): void {
  synth = {
    spoken: [],
    cancels: 0,
    speak(u) {
      this.spoken.push(u);
    },
    cancel() {
      this.cancels += 1;
    },
    getVoices: () => VOICES,
  };
  globals.window = { speechSynthesis: synth };
  globals.SpeechSynthesisUtterance = FakeUtterance;
}

function removeSpeech(): void {
  if (originalWindow === undefined) delete globals.window;
  else globals.window = originalWindow;
  if (originalUtterance === undefined) delete globals.SpeechSynthesisUtterance;
  else globals.SpeechSynthesisUtterance = originalUtterance;
}

beforeEach(installSpeech);
afterEach(() => {
  stopSpeaking();
  removeSpeech();
});

const last = (): FakeUtterance => synth.spoken[synth.spoken.length - 1];

test("empty state: without a browser speech engine, the caller gets a clear message and nothing is spoken", () => {
  removeSpeech();
  const errors: string[] = [];
  assert.equal(isSpeechOutputSupported(), false);
  assert.deepEqual(listVoices(), []);
  speakText("Hello", { onError: (message) => errors.push(message) });
  assert.deepEqual(errors, ["Read-aloud is not supported in this browser."]);
});

test("happy path: short text is spoken as one passage and onEnd fires after it finishes", () => {
  const parts: [number, number][] = [];
  let ended = 0;
  speakText("Good morning.", { onPart: (i, n) => parts.push([i, n]), onEnd: () => (ended += 1) });
  assert.equal(synth.spoken.length, 1);
  assert.equal(last().text, "Good morning.");
  assert.equal(last().rate, 1);
  assert.deepEqual(parts, [[0, 1]]);
  assert.equal(ended, 0);
  last().onend?.();
  assert.equal(ended, 1);
});

test("passages are spoken in order, one after another, when each one ends", () => {
  const text = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
  const seen: number[] = [];
  let total = 0;
  let ended = 0;
  speakText(text, {
    onPart: (i, n) => {
      seen.push(i);
      total = n;
    },
    onEnd: () => (ended += 1),
  });
  assert.ok(total > 1, "long text should be split");
  assert.deepEqual(seen, [0]);
  for (let i = 0; i < total; i += 1) {
    assert.equal(synth.spoken.length, i + 1);
    assert.equal(synth.spoken[i].text, toSpeechParts(text)[i]);
    synth.spoken[i].onend?.();
  }
  assert.deepEqual(seen, Array.from({ length: total }, (_, i) => i));
  assert.equal(ended, 1);
});

test("from: speaking resumes at the given passage index", () => {
  const text = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
  const seen: number[] = [];
  speakText(text, { from: 2, onPart: (i) => seen.push(i) });
  assert.deepEqual(seen, [2]);
  assert.equal(synth.spoken[0].text, toSpeechParts(text)[2]);
});

test("voice and rate: the voice with the matching voiceURI is used, rate defaults to 1", () => {
  speakText("Hi", { voiceURI: "voice-ben", rate: 0.8 });
  assert.equal((last().voice as { name: string }).name, "Ben");
  assert.equal(last().rate, 0.8);
});

test("voice: an unknown voiceURI falls back to the browser default voice", () => {
  speakText("Hi", { voiceURI: "missing" });
  assert.equal(last().voice, null);
});

test("speaking again cancels the previous speech first", () => {
  speakText("first");
  const before = synth.cancels;
  speakText("second");
  assert.equal(synth.cancels, before + 1);
});

test("a replaced utterance that finishes late does not move the newer speech on", () => {
  let ended = 0;
  speakText("Old text.", { onEnd: () => (ended += 1) });
  const old = last();
  speakText("New text.");
  old.onend?.();
  assert.equal(synth.spoken.length, 2);
  assert.equal(ended, 0);
});

test("stopSpeaking: a stopped utterance does not call onEnd or start the next passage", () => {
  const text = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
  let ended = 0;
  speakText(text, { onEnd: () => (ended += 1) });
  const first = last();
  stopSpeaking();
  first.onend?.();
  assert.equal(synth.spoken.length, 1);
  assert.equal(ended, 0);
});

test("user stop: an 'interrupted' or 'canceled' error is silent", () => {
  for (const error of ["interrupted", "canceled"]) {
    const errors: string[] = [];
    speakText("Hi", { onError: (message) => errors.push(message) });
    last().onerror?.({ error });
    assert.deepEqual(errors, [], `error ${error} should not be reported`);
  }
});

test("error path: a real playback failure reports a message and stops the queue", () => {
  const errors: string[] = [];
  let ended = 0;
  speakText("Hi", { onError: (message) => errors.push(message), onEnd: () => (ended += 1) });
  last().onerror?.({ error: "synthesis-failed" });
  assert.deepEqual(errors, ["The browser could not read this text aloud. Try another voice."]);
  assert.equal(ended, 0);
});

test("empty text gives no utterance and calls onEnd straight away", () => {
  let ended = 0;
  speakText("", { onEnd: () => (ended += 1) });
  assert.equal(synth.spoken.length, 0);
  assert.equal(ended, 1);
});
