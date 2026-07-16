import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NoteSelector } from "@/src/components/NoteSelector";
import { LOW_FINGERINGS, getDefaultFingerings, getPitchById } from "@/src/data/noteCatalog";

function renderSelector(overrides: Partial<React.ComponentProps<typeof NoteSelector>> = {}) {
  const props: React.ComponentProps<typeof NoteSelector> = {
    register: "low",
    fingerings: LOW_FINGERINGS,
    selectedFingeringId: "low-c4",
    displayedFingeringId: "low-c4",
    pending: false,
    onSelect: vi.fn(),
    onSustainStart: vi.fn(),
    onSustainEnd: vi.fn(() => true),
    onOneShot: vi.fn(),
    ...overrides,
  };
  const result = render(<NoteSelector {...props} />);
  return { props, ...result };
}

describe("NoteSelector", () => {
  it("renders the exact 8/5/5 register button counts", () => {
    const { rerender } = renderSelector();
    expect(screen.getAllByRole("radio")).toHaveLength(8);

    rerender(<NoteSelector {...renderSelectorProps("high")} />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(
      screen.getByRole("radiogroup", { name: "높은 계이름 음 선택" }).style
        .getPropertyValue("--selector-columns"),
    ).toBe("3");

    rerender(<NoteSelector {...renderSelectorProps("chromatic")} />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    const firstChromatic = screen.getByRole("radio", {
      name: "Alt+1, 도♯/레♭ C♯4/D♭4, 반음 운지 보기",
    });
    expect(firstChromatic).toHaveTextContent("도♯/레♭");
    expect(firstChromatic).toHaveTextContent("C♯4/D♭4");
  });

  it("exposes stable C4-based accessible names", () => {
    renderSelector();
    expect(screen.getByRole("radio", { name: "Ctrl+1, 도 C4, 낮은 계이름 운지 보기" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Ctrl+8, 높은 도 C5, 낮은 계이름 운지 보기" })).toBeVisible();
  });

  it("uses native click as the semantic selection path", async () => {
    const user = userEvent.setup();
    const { props } = renderSelector();
    await user.click(screen.getByRole("radio", { name: "Ctrl+2, 레 D4, 낮은 계이름 운지 보기" }));
    expect(props.onSelect).toHaveBeenCalledOnce();
    expect(props.onSelect).toHaveBeenCalledWith(LOW_FINGERINGS[1]);
  });

  it("moves and selects with arrows, Home and End", () => {
    const { props } = renderSelector();
    const first = screen.getByRole("radio", { name: "Ctrl+1, 도 C4, 낮은 계이름 운지 보기" });
    fireEvent.keyDown(first, { key: "ArrowRight" });
    fireEvent.keyDown(first, { key: "End" });
    expect(props.onSelect).toHaveBeenNthCalledWith(1, LOW_FINGERINGS[1]);
    expect(props.onSelect).toHaveBeenNthCalledWith(2, LOW_FINGERINGS[7]);
  });

  it("ends matching pointer voices on cancel and unmount", () => {
    const { props, unmount } = renderSelector();
    const first = screen.getByRole("radio", { name: "Ctrl+1, 도 C4, 낮은 계이름 운지 보기" });
    const down17 = pointerEvent("pointerdown", 17);
    fireEvent(first, down17);
    expect(props.onSustainStart).toHaveBeenCalledWith(getPitchById("C4"), "pointer:17");

    fireEvent(first, pointerEvent("pointercancel", 17));
    expect(props.onSustainEnd).toHaveBeenCalledWith("pointer:17");

    fireEvent(first, pointerEvent("pointerdown", 18));
    unmount();
    expect(props.onSustainEnd).toHaveBeenCalledWith("pointer:18");
  });

  it("plays a short one-shot for quick pointer taps", () => {
    const { props } = renderSelector();
    const first = screen.getByRole("radio", { name: "Ctrl+1, 도 C4, 낮은 계이름 운지 보기" });
    fireEvent(first, pointerEvent("pointerdown", 23));
    fireEvent(first, pointerEvent("pointerup", 23));
    expect(props.onSustainEnd).toHaveBeenCalledWith("pointer:23");
    expect(props.onOneShot).toHaveBeenCalledWith(getPitchById("C4"), expect.stringMatching(/^tap:low-c4:/));
  });

  it("does not replay a stale pointer release over the latest pointer voice", () => {
    let currentOwner: string | null = null;
    const onSustainStart = vi.fn((_: unknown, owner: string) => {
      currentOwner = owner;
    });
    const onSustainEnd = vi.fn((owner: string) => {
      if (currentOwner !== owner) return false;
      currentOwner = null;
      return true;
    });
    const onOneShot = vi.fn();
    renderSelector({ onSustainStart, onSustainEnd, onOneShot });

    const first = screen.getByRole("radio", { name: "Ctrl+1, 도 C4, 낮은 계이름 운지 보기" });
    const second = screen.getByRole("radio", { name: "Ctrl+2, 레 D4, 낮은 계이름 운지 보기" });
    fireEvent(first, pointerEvent("pointerdown", 31));
    fireEvent(second, pointerEvent("pointerdown", 32));

    fireEvent(first, pointerEvent("pointerup", 31));
    expect(onSustainEnd).toHaveBeenLastCalledWith("pointer:31");
    expect(onOneShot).not.toHaveBeenCalled();

    fireEvent(second, pointerEvent("pointerup", 32));
    expect(onSustainEnd).toHaveBeenLastCalledWith("pointer:32");
    expect(onOneShot).toHaveBeenCalledOnce();
    expect(onOneShot).toHaveBeenCalledWith(getPitchById("D4"), expect.stringMatching(/^tap:low-d4:/));
  });
});

function pointerEvent(type: string, pointerId: number): Event {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, "pointerId", { value: pointerId });
  return event;
}

function renderSelectorProps(register: "low" | "high" | "chromatic"): React.ComponentProps<typeof NoteSelector> {
  const first = getDefaultFingerings(register)[0];
  return {
    register,
    fingerings: getDefaultFingerings(register),
    selectedFingeringId: first.id,
    displayedFingeringId: first.id,
    pending: false,
    onSelect: vi.fn(),
    onSustainStart: vi.fn(),
    onSustainEnd: vi.fn(() => true),
    onOneShot: vi.fn(),
  };
}
