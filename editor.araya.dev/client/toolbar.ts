/**
 * Markdown insertion helpers for the toolbar.
 *
 * On a phone there is no keyboard shortcut for any of this, so the buttons are
 * the only way to get markdown syntax in without fighting the software
 * keyboard's autocorrect. The keyboard shortcuts follow the GitHub comment box
 * so the muscle memory carries over.
 */

export type Command =
  | "heading"
  | "bold"
  | "italic"
  | "link"
  | "code"
  | "quote"
  | "list"
  | "ordered"
  | "footnote";

interface Wrap {
  before: string;
  after: string;
  placeholder: string;
}

const WRAPS: Record<"bold" | "italic" | "link" | "code", Wrap> = {
  bold: { before: "**", after: "**", placeholder: "太字" },
  italic: { before: "_", after: "_", placeholder: "斜体" },
  link: { before: "[", after: "](https://)", placeholder: "リンクテキスト" },
  code: { before: "`", after: "`", placeholder: "code" },
};

const LINE_PREFIXES: Record<"heading" | "quote" | "list" | "ordered", string> =
  {
    heading: "## ",
    quote: "> ",
    list: "- ",
    ordered: "1. ",
  };

export function applyCommand(
  textarea: HTMLTextAreaElement,
  command: Command,
): void {
  if (command === "footnote") {
    insertFootnote(textarea);
  } else if (command in WRAPS) {
    wrapSelection(textarea, WRAPS[command as keyof typeof WRAPS]);
  } else {
    prefixLines(textarea, LINE_PREFIXES[command as keyof typeof LINE_PREFIXES]);
  }
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  textarea.focus();
}

/**
 * Where a new footnote goes: a reference right after the caret (or selection)
 * and its definition appended to the end of the post, which is where the
 * author has to go next to write it. Numbering continues from the highest
 * numeric label already in the text, so deleting a footnote never makes the
 * next one reuse a label that is still referenced elsewhere.
 *
 * `edits` are ordered from the end of the text backwards so each one can be
 * applied without shifting the positions of the rest.
 *
 * @example
 * planFootnote("本文", 2);
 * // { edits: [{ from: 2, to: 2, text: "\n\n[^1]: " },
 * //           { from: 2, to: 2, text: "[^1]" }], caret: 14 }
 */
export function planFootnote(
  value: string,
  caret: number,
): { edits: Edit[]; caret: number } {
  let highest = 0;
  for (const match of value.matchAll(/\[\^(\d+)\]/g)) {
    highest = Math.max(highest, Number(match[1]));
  }
  const label = `[^${highest + 1}]`;

  const lastLine = value.slice(value.lastIndexOf("\n") + 1);
  const separator =
    value === "" || value.endsWith("\n\n")
      ? ""
      : value.endsWith("\n")
        ? "\n"
        : // Consecutive definitions read better as one block.
          /^\[\^[^\]]+\]:/.test(lastLine)
          ? "\n"
          : "\n\n";
  const definition = `${separator}${label}: `;

  return {
    edits: [
      { from: value.length, to: value.length, text: definition },
      { from: caret, to: caret, text: label },
    ],
    caret: value.length + label.length + definition.length,
  };
}

function insertFootnote(textarea: HTMLTextAreaElement): void {
  const plan = planFootnote(textarea.value, textarea.selectionEnd);
  for (const edit of plan.edits) {
    replaceRange(textarea, edit.from, edit.to, edit.text);
  }
  textarea.setSelectionRange(plan.caret, plan.caret);
}

function wrapSelection(textarea: HTMLTextAreaElement, wrap: Wrap): void {
  const { selectionStart: start, selectionEnd: end, value } = textarea;
  const selected = value.slice(start, end);
  const text = selected === "" ? wrap.placeholder : selected;
  replaceRange(textarea, start, end, `${wrap.before}${text}${wrap.after}`);
  // With nothing selected, leave the placeholder selected so typing replaces it.
  const textStart = start + wrap.before.length;
  textarea.setSelectionRange(textStart, textStart + text.length);
}

function prefixLines(textarea: HTMLTextAreaElement, prefix: string): void {
  const { value } = textarea;
  const lineStart = value.lastIndexOf("\n", textarea.selectionStart - 1) + 1;
  const lineEndIndex = value.indexOf("\n", textarea.selectionEnd);
  const lineEnd = lineEndIndex < 0 ? value.length : lineEndIndex;

  const block = value.slice(lineStart, lineEnd);
  const lines = block.split("\n");
  const allPrefixed = lines.every((line) => line.startsWith(prefix));
  const next = lines
    .map((line) => (allPrefixed ? line.slice(prefix.length) : prefix + line))
    .join("\n");

  replaceRange(textarea, lineStart, lineEnd, next);
  textarea.setSelectionRange(lineStart, lineStart + next.length);
}

/**
 * Maps a keydown to the same command the toolbar button would run.
 *
 * Shifted symbols are matched on `code` because `key` depends on the keyboard
 * layout (shift+8 is `*` on US, `(` on JIS).
 */
export function shortcutCommand(event: KeyboardEvent): Command | null {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) return null;
  if (event.shiftKey) {
    switch (event.code) {
      case "Digit7":
        return "ordered";
      case "Digit8":
        return "list";
      case "Period":
        return "quote";
      default:
        return null;
    }
  }
  switch (event.key.toLowerCase()) {
    case "b":
      return "bold";
    case "i":
      return "italic";
    case "k":
      return "link";
    case "e":
      return "code";
    default:
      return null;
  }
}

export interface Edit {
  from: number;
  to: number;
  text: string;
}

const LIST_ITEM = /^(\s*)([-*+]|\d+\.)\s(\[[ xX]\]\s)?(.*)$/;

/**
 * What pressing Enter should do when the caret sits at the end of a list item:
 * start the next item, or, on an item with no content, end the list.
 * Returns null when Enter should behave normally.
 *
 * @example
 * continueList("- a", 3); // { from: 3, to: 3, text: "\n- " }
 * continueList("1. a\n2. b", 9); // { from: 9, to: 9, text: "\n3. " }
 * continueList("- ", 2); // { from: 0, to: 2, text: "" }
 */
export function continueList(value: string, caret: number): Edit | null {
  const lineStart = value.lastIndexOf("\n", caret - 1) + 1;
  const lineEndIndex = value.indexOf("\n", caret);
  const lineEnd = lineEndIndex < 0 ? value.length : lineEndIndex;
  if (caret !== lineEnd) return null;

  const match = LIST_ITEM.exec(value.slice(lineStart, lineEnd));
  if (match === null) return null;
  const [, indent, marker, task, content] = match;

  if (content === "") return { from: lineStart, to: lineEnd, text: "" };

  const next = /^\d+/.test(marker)
    ? `${Number.parseInt(marker, 10) + 1}.`
    : marker;
  return {
    from: caret,
    to: caret,
    text: `\n${indent}${next} ${task === undefined ? "" : "[ ] "}`,
  };
}

/**
 * Runs the shortcut or list continuation for a keydown, and reports whether it
 * handled the event.
 */
export function handleKeydown(
  event: KeyboardEvent,
  textarea: HTMLTextAreaElement,
): boolean {
  // Enter that confirms an IME conversion must reach the IME untouched.
  if (event.isComposing) return false;

  const command = shortcutCommand(event);
  if (command !== null) {
    event.preventDefault();
    applyCommand(textarea, command);
    return true;
  }

  if (
    event.key === "Enter" &&
    !event.shiftKey &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    textarea.selectionStart === textarea.selectionEnd
  ) {
    const edit = continueList(textarea.value, textarea.selectionStart);
    if (edit !== null) {
      event.preventDefault();
      replaceRange(textarea, edit.from, edit.to, edit.text);
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }
  }
  return false;
}

/**
 * Pasting a URL over selected text turns the selection into a link instead of
 * replacing it. Returns whether it handled the paste.
 */
export function pasteLink(
  event: ClipboardEvent,
  textarea: HTMLTextAreaElement,
): boolean {
  const pasted = event.clipboardData?.getData("text/plain").trim() ?? "";
  const { selectionStart: start, selectionEnd: end, value } = textarea;
  if (start === end || !/^https?:\/\/\S+$/.test(pasted)) return false;
  const selected = value.slice(start, end);
  if (selected.includes("\n")) return false;

  event.preventDefault();
  replaceRange(textarea, start, end, `[${selected}](${pasted})`);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  return true;
}

export function insertAtCursor(
  textarea: HTMLTextAreaElement,
  text: string,
): void {
  const { selectionStart: start, selectionEnd: end } = textarea;
  replaceRange(textarea, start, end, text);
  const caret = start + text.length;
  textarea.setSelectionRange(caret, caret);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Uses execCommand where it exists so the change lands on the browser's native
 * undo stack: retyping a paragraph because the toolbar ate ctrl+z is the kind
 * of thing that makes an editor unusable.
 */
function replaceRange(
  textarea: HTMLTextAreaElement,
  start: number,
  end: number,
  text: string,
): void {
  textarea.focus();
  textarea.setSelectionRange(start, end);
  if (!document.execCommand?.("insertText", false, text)) {
    const { value } = textarea;
    textarea.value = value.slice(0, start) + text + value.slice(end);
  }
}
