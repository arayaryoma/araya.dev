import assert from "node:assert/strict";
import { test } from "node:test";
import { continueList, planFootnote } from "../client/toolbar";

test("Enter at the end of a bullet starts the next bullet", () => {
  assert.deepEqual(continueList("- a", 3), { from: 3, to: 3, text: "\n- " });
});

test("numbered items count up and nested items keep their indent", () => {
  assert.deepEqual(continueList("1. a\n2. b", 9), {
    from: 9,
    to: 9,
    text: "\n3. ",
  });
  assert.deepEqual(continueList("  - a", 5), {
    from: 5,
    to: 5,
    text: "\n  - ",
  });
});

test("a task item continues as an unchecked task", () => {
  assert.deepEqual(continueList("- [x] done", 10), {
    from: 10,
    to: 10,
    text: "\n- [ ] ",
  });
});

test("Enter on an empty item ends the list", () => {
  assert.deepEqual(continueList("a\n- ", 4), { from: 2, to: 4, text: "" });
});

test("Enter elsewhere is left to the browser", () => {
  assert.equal(continueList("plain", 5), null);
  assert.equal(continueList("- abc", 3), null);
});

test("a footnote reference goes at the caret and its definition at the end", () => {
  assert.deepEqual(planFootnote("本文", 2), {
    edits: [
      { from: 2, to: 2, text: "\n\n[^1]: " },
      { from: 2, to: 2, text: "[^1]" },
    ],
    caret: 14,
  });
});

test("footnote numbering continues from the highest label", () => {
  const value = "a[^3] b[^note]\n\n[^3]: x\n[^note]: y";
  const { edits } = planFootnote(value, 1);
  assert.deepEqual(edits[0], {
    from: value.length,
    to: value.length,
    text: "\n[^4]: ",
  });
  assert.equal(edits[1].text, "[^4]");
});
