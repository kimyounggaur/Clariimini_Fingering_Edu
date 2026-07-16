"use client";

import { useRef } from "react";
import type { FingeringId, FingeringVariant } from "@/src/data/fingerings";

interface FingeringVariantSelectorProps {
  variants: readonly FingeringVariant[];
  selectedFingeringId: FingeringId;
  onSelect(fingering: FingeringVariant): void;
}

export function FingeringVariantSelector({
  variants,
  selectedFingeringId,
  onSelect,
}: FingeringVariantSelectorProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  if (variants.length < 2) return null;

  const move = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = variants.length - 1;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + variants.length) % variants.length;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % variants.length;
    onSelect(variants[nextIndex]);
    requestAnimationFrame(() => refs.current[nextIndex]?.focus());
  };

  return (
    <section className="variant-selector" aria-labelledby="variant-selector-title">
      <div className="variant-selector__heading">
        <h2 id="variant-selector-title">같은 음의 다른 운지</h2>
        <span>소리는 그대로예요</span>
      </div>
      <div className="variant-selector__chips" role="radiogroup" aria-label="대체 운지 선택">
        {variants.map((variant, index) => (
          <button
            key={variant.id}
            ref={(element) => { refs.current[index] = element; }}
            type="button"
            role="radio"
            aria-checked={selectedFingeringId === variant.id}
            tabIndex={selectedFingeringId === variant.id ? 0 : -1}
            className="variant-chip"
            onClick={() => onSelect(variant)}
            onKeyDown={(event) => move(event, index)}
          >
            <b>v{variant.variantIndex}</b>
            <span>{variant.variantLabel.replace(/^(대표|대체) · /, "")}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
