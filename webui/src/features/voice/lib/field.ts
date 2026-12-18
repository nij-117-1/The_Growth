// src/features/voice/lib/field.ts
/**
 * Writes spoken text into a text field the way a keyboard would: at the cursor, with a space when
 * needed. It sets the value through the native setter and fires an input event, so React state,
 * controlled inputs, and react-hook-form's register() all pick the change up.
 */

type TextField = HTMLInputElement | HTMLTextAreaElement;

export function insertSpokenText(field: TextField, spoken: string): void {
  const text = spoken.trim();
  if (!text) return;

  const current = field.value;
  const start = field.selectionStart ?? current.length;
  const end = field.selectionEnd ?? current.length;
  const before = current.slice(0, start);
  const needsSpace = before.length > 0 && !/\s$/.test(before);
  const insert = (needsSpace ? " " : "") + text;
  const next = before + insert + current.slice(end);

  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  setter?.call(field, next);
  field.dispatchEvent(new Event("input", { bubbles: true }));

  const caret = before.length + insert.length;
  field.focus();
  field.setSelectionRange(caret, caret);
}
