import {
  DEFAULT_FINGERING_IDS,
  SHORTCUT_BINDINGS,
  type ShortcutBinding,
} from "../data/noteCatalog";
import type { FingeringId, RegisterId } from "../data/fingerings";

export interface ShortcutEventLike {
  code: string;
  key?: string;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  repeat?: boolean;
  isComposing?: boolean;
  target?: EventTarget | null;
  getModifierState?(keyArg: string): boolean;
}

export interface ResolvedShortcut {
  fingeringId: FingeringId;
  register: RegisterId;
  digit: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  legacyAlias: boolean;
}

function digitFromCode(code: string): ResolvedShortcut["digit"] | null {
  const match = /^Digit([1-8])$/.exec(code);
  return match ? (Number(match[1]) as ResolvedShortcut["digit"]) : null;
}

export function isEditableTarget(target: EventTarget | null | undefined): boolean {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
    return true;
  }
  return target.closest(
    '[contenteditable=""], [contenteditable="true"], [role="textbox"], dialog[open], [role="dialog"][aria-modal="true"]',
  ) !== null;
}

function findBinding(
  digit: ResolvedShortcut["digit"],
  event: ShortcutEventLike,
): ShortcutBinding | undefined {
  return SHORTCUT_BINDINGS.find((binding) =>
    binding.digit === digit &&
    binding.ctrl === event.ctrlKey &&
    binding.shift === event.shiftKey &&
    binding.alt === event.altKey,
  );
}

/** 브라우저 KeyboardEvent를 앱의 한 운지 선택으로만 해석하는 순수 resolver. */
export function resolveShortcut(event: ShortcutEventLike): ResolvedShortcut | null {
  if (
    event.repeat ||
    event.isComposing ||
    event.metaKey ||
    event.getModifierState?.("AltGraph") ||
    isEditableTarget(event.target)
  ) {
    return null;
  }

  const digit = digitFromCode(event.code);
  if (digit === null) return null;

  const modifierCount = Number(event.ctrlKey) + Number(event.shiftKey) + Number(event.altKey);
  if (modifierCount === 0) {
    return {
      fingeringId: DEFAULT_FINGERING_IDS.low[digit - 1],
      register: "low",
      digit,
      legacyAlias: true,
    };
  }
  if (modifierCount !== 1) return null;

  const binding = findBinding(digit, event);
  return binding
    ? {
        fingeringId: binding.defaultFingeringId,
        register: binding.register,
        digit,
        legacyAlias: false,
      }
    : null;
}
