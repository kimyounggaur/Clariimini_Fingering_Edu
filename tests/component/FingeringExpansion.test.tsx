import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RegisterTabs } from "@/src/components/RegisterTabs";
import { FingeringVariantSelector } from "@/src/components/FingeringVariantSelector";
import { VectorFingeringStage } from "@/src/components/VectorFingeringStage";
import { getFingeringById, getPitchForFingering, getVariants } from "@/src/data/noteCatalog";

describe("expanded fingering controls", () => {
  it("exposes three named register tabs", () => {
    const onSelect = vi.fn();
    render(<RegisterTabs activeRegister="low" onSelect={onSelect} />);
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(screen.getByRole("tab", { name: /낮은 계이름/ })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: /반음/ }));
    expect(onSelect).toHaveBeenCalledWith("chromatic");
  });

  it("shows variant chips only for pitches with alternatives", () => {
    const onSelect = vi.fn();
    const variants = getVariants("chromatic", "As4");
    const { rerender } = render(
      <FingeringVariantSelector variants={variants} selectedFingeringId="chromatic-as4-v1" onSelect={onSelect} />,
    );
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    fireEvent.click(screen.getByRole("radio", { name: /1&1/ }));
    expect(onSelect).toHaveBeenCalledWith(getFingeringById("chromatic-as4-v2"));
    fireEvent.keyDown(screen.getByRole("radio", { name: /포크 1\+3/ }), { key: "End" });
    expect(onSelect).toHaveBeenCalledWith(getFingeringById("chromatic-as4-v4"));

    rerender(
      <FingeringVariantSelector variants={getVariants("high", "G5")} selectedFingeringId="high-g5-express-v1" onSelect={onSelect} />,
    );
    expect(screen.queryByRole("radiogroup", { name: "대체 운지 선택" })).not.toBeInTheDocument();
  });

  it("renders high notes as an intentional diagram-only hero", () => {
    const fingering = getFingeringById("high-c5-express-v1");
    const onTransitionEnd = vi.fn();
    const { container } = render(
      <VectorFingeringStage
        fingering={fingering}
        pitch={getPitchForFingering(fingering)}
        changes={[]}
        slowMode={false}
        replayNonce={0}
        onTransitionEnd={onTransitionEnd}
      />,
    );
    expect(screen.getByRole("img", { name: "높은 도 C5 확대 운지 도식" })).toBeVisible();
    expect(screen.getByText("공식 운지표 기반 도식")).toBeVisible();
    expect(container.querySelectorAll(".vector-contact")).toHaveLength(9);
    expect(container.querySelectorAll(".vector-contact.is-pressed")).toHaveLength(4);
  });

  it("blocks context menu and drag save gestures on diagram-only stages too", () => {
    const fingering = getFingeringById("high-c5-express-v1");
    const { container } = render(
      <VectorFingeringStage
        fingering={fingering}
        pitch={getPitchForFingering(fingering)}
        changes={[]}
        slowMode={false}
        replayNonce={0}
        onTransitionEnd={vi.fn()}
      />,
    );

    const stage = container.querySelector(".pose-stage");
    const svg = container.querySelector(".vector-instrument");
    expect(stage).toHaveAttribute("data-protected-media", "true");

    const contextMenu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    stage?.dispatchEvent(contextMenu);
    expect(contextMenu.defaultPrevented).toBe(true);

    const dragStart = new Event("dragstart", { bubbles: true, cancelable: true });
    svg?.dispatchEvent(dragStart);
    expect(dragStart.defaultPrevented).toBe(true);
  });
});
