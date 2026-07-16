"use client";

import { useRef } from "react";
import { REGISTER_LABELS, REGISTER_SHORT_LABELS } from "@/src/data/noteCatalog";
import type { RegisterId } from "@/src/data/fingerings";

const REGISTERS: readonly RegisterId[] = ["low", "high", "chromatic"];

interface RegisterTabsProps {
  activeRegister: RegisterId;
  onSelect(register: RegisterId): void;
}

export function RegisterTabs({ activeRegister, onSelect }: RegisterTabsProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const move = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = REGISTERS.length - 1;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + REGISTERS.length) % REGISTERS.length;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % REGISTERS.length;
    onSelect(REGISTERS[nextIndex]);
    requestAnimationFrame(() => refs.current[nextIndex]?.focus());
  };

  return (
    <div className="register-tabs" role="tablist" aria-label="운지 분류 선택">
      {REGISTERS.map((register, index) => (
        <button
          key={register}
          ref={(element) => { refs.current[index] = element; }}
          id={`register-tab-${register}`}
          type="button"
          role="tab"
          aria-selected={activeRegister === register}
          aria-controls="register-note-panel"
          tabIndex={activeRegister === register ? 0 : -1}
          onClick={() => onSelect(register)}
          onKeyDown={(event) => move(event, index)}
        >
          <span>{REGISTER_LABELS[register]}</span>
          <small>{REGISTER_SHORT_LABELS[register]}+숫자</small>
        </button>
      ))}
    </div>
  );
}
