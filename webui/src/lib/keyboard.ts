// src/lib/keyboard.ts
/** True when a key press belongs to a text field or editor, not to an app shortcut. */
export function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest("input, textarea, select, [role='textbox'], .monaco-editor") !== null)
  );
}

/** True inside an editor that has its own formatting shortcuts. */
export function isRichEditorTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || target.closest(".monaco-editor") !== null);
}
