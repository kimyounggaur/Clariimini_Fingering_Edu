import { describe, expect, it } from "vitest";

import {
  isEditableTarget,
  resolveShortcut,
  type ShortcutEventLike,
} from "../../src/input/shortcutMap";

function event(overrides: Partial<ShortcutEventLike> = {}): ShortcutEventLike {
  return {
    code: "Digit1",
    key: "1",
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    metaKey: false,
    repeat: false,
    isComposing: false,
    target: document.body,
    getModifierState: () => false,
    ...overrides,
  };
}

describe("resolveShortcut", () => {
  it("Ctrl+Digit1~8을 low C4-C5 기본 운지에 매핑한다", () => {
    const expected = [
      "low-c4",
      "low-d4",
      "low-e4",
      "low-f4",
      "low-g4",
      "low-a4",
      "low-b4",
      "low-c5-default",
    ];
    expect(expected.map((_, index) => resolveShortcut(event({
      code: `Digit${index + 1}`,
      ctrlKey: true,
    }))?.fingeringId)).toEqual(expected);
  });

  it("Shift+Digit1~5를 high 대표 운지에 event.key와 무관하게 매핑한다", () => {
    const expected = [
      "high-c5-express-v1",
      "high-d5-express-v1",
      "high-e5-express-v1",
      "high-f5-express-v1",
      "high-g5-express-v1",
    ];
    const resolved = expected.map((_, index) => resolveShortcut(event({
      code: `Digit${index + 1}`,
      key: ["!", "@", "#", "$", "%"][index],
      shiftKey: true,
    })));

    expect(resolved.map((result) => result?.fingeringId)).toEqual(expected);
    expect(resolved.every((result) => result?.register === "high" && result.legacyAlias === false)).toBe(true);
  });

  it("Alt+Digit1~5를 다섯 반음의 v1에 매핑한다", () => {
    const expected = [
      "chromatic-cs4-v1",
      "chromatic-ds4-v1",
      "chromatic-fs4-v1",
      "chromatic-gs4-v1",
      "chromatic-as4-v1",
    ];
    const resolved = expected.map((_, index) => resolveShortcut(event({
      code: `Digit${index + 1}`,
      altKey: true,
    })));

    expect(resolved.map((result) => result?.fingeringId)).toEqual(expected);
    expect(resolved.every((result) => result?.register === "chromatic" && result.legacyAlias === false)).toBe(true);
  });

  it("modifier 없는 Digit1~8을 low 호환 별칭으로 유지한다", () => {
    const resolved = Array.from({ length: 8 }, (_, index) => resolveShortcut(event({
      code: `Digit${index + 1}`,
    })));
    expect(resolved.map((result) => result?.fingeringId)).toEqual([
      "low-c4",
      "low-d4",
      "low-e4",
      "low-f4",
      "low-g4",
      "low-a4",
      "low-b4",
      "low-c5-default",
    ]);
    expect(resolved.every((result) => result?.legacyAlias === true)).toBe(true);
  });

  it("미매핑 숫자열과 numpad를 거부한다", () => {
    for (const code of ["Digit9", "Digit0", "Numpad1", "KeyA"]) {
      expect(resolveShortcut(event({ code, ctrlKey: true }))).toBeNull();
    }
    for (const digit of [6, 7, 8]) {
      expect(resolveShortcut(event({ code: `Digit${digit}`, shiftKey: true }))).toBeNull();
      expect(resolveShortcut(event({ code: `Digit${digit}`, altKey: true }))).toBeNull();
    }
  });

  it("복합 modifier와 Meta를 거부한다", () => {
    expect(resolveShortcut(event({ ctrlKey: true, shiftKey: true }))).toBeNull();
    expect(resolveShortcut(event({ ctrlKey: true, altKey: true }))).toBeNull();
    expect(resolveShortcut(event({ shiftKey: true, altKey: true }))).toBeNull();
    expect(resolveShortcut(event({ ctrlKey: true, shiftKey: true, altKey: true }))).toBeNull();
    expect(resolveShortcut(event({ metaKey: true }))).toBeNull();
    expect(resolveShortcut(event({ metaKey: true, ctrlKey: true }))).toBeNull();
  });

  it("repeat, IME composition과 AltGraph 입력을 거부한다", () => {
    expect(resolveShortcut(event({ ctrlKey: true, repeat: true }))).toBeNull();
    expect(resolveShortcut(event({ ctrlKey: true, isComposing: true }))).toBeNull();
    expect(resolveShortcut(event({
      ctrlKey: true,
      altKey: true,
      getModifierState: (name) => name === "AltGraph",
    }))).toBeNull();
  });

  it("input, textarea, select, contenteditable와 textbox 안의 입력을 거부한다", () => {
    const input = document.createElement("input");
    const textarea = document.createElement("textarea");
    const select = document.createElement("select");
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    const editableChild = document.createElement("span");
    editable.appendChild(editableChild);
    const textbox = document.createElement("div");
    textbox.setAttribute("role", "textbox");

    for (const target of [input, textarea, select, editableChild, textbox]) {
      expect(isEditableTarget(target)).toBe(true);
      expect(resolveShortcut(event({ ctrlKey: true, target }))).toBeNull();
    }
  });

  it("열린 modal dialog가 소유한 키 입력을 거부한다", () => {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("open", "");
    const button = document.createElement("button");
    dialog.appendChild(button);
    document.body.appendChild(dialog);

    expect(resolveShortcut(event({ ctrlKey: true, target: button }))).toBeNull();
    dialog.remove();
  });
});
