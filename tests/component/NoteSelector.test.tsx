import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NoteSelector } from "@/src/components/NoteSelector";
import { NOTES } from "@/src/data/fingerings";

function renderSelector(overrides: Partial<React.ComponentProps<typeof NoteSelector>> = {}) {
  const props: React.ComponentProps<typeof NoteSelector> = {
    notes: NOTES,
    selectedNoteId: "C3",
    displayedNoteId: "C3",
    pending: false,
    onSelect: vi.fn(),
    onSustainStart: vi.fn(),
    onSustainEnd: vi.fn(),
    onOneShot: vi.fn(),
    ...overrides,
  };
  render(<NoteSelector {...props} />);
  return props;
}

describe("NoteSelector", () => {
  it("exposes eight radios with stable accessible names", () => {
    renderSelector();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(8);
    expect(screen.getByRole("radio", { name: "1번 도 C3 운지 보기" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "8번 높은 도 C4 운지 보기" })).toBeVisible();
  });

  it("uses native click as the single semantic selection path", async () => {
    const user = userEvent.setup();
    const props = renderSelector();
    await user.click(screen.getByRole("radio", { name: "2번 레 D3 운지 보기" }));
    expect(props.onSelect).toHaveBeenCalledTimes(1);
    expect(props.onSelect).toHaveBeenCalledWith(NOTES[1]);
  });

  it("moves and selects with arrow keys", () => {
    const props = renderSelector();
    const first = screen.getByRole("radio", { name: "1번 도 C3 운지 보기" });
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(props.onSelect).toHaveBeenCalledWith(NOTES[1]);
  });

  it("ends the matching pointer voice on cancel without dispatching selection", () => {
    const props = renderSelector();
    const first = screen.getByRole("radio", { name: "1번 도 C3 운지 보기" });

    const pointerDown = new Event("pointerdown", { bubbles: true });
    Object.defineProperty(pointerDown, "pointerId", { value: 17 });
    const pointerCancel = new Event("pointercancel", { bubbles: true });
    Object.defineProperty(pointerCancel, "pointerId", { value: 17 });

    fireEvent(first, pointerDown);
    expect(props.onSustainStart).toHaveBeenCalledWith(NOTES[0], "pointer:17");
    expect(props.onSelect).not.toHaveBeenCalled();

    fireEvent(first, pointerCancel);
    expect(props.onSustainEnd).toHaveBeenCalledWith("pointer:17");
    expect(props.onSelect).not.toHaveBeenCalled();
  });

  it("plays a short one-shot for quick pointer taps", () => {
    const props = renderSelector();
    const first = screen.getByRole("radio", { name: "1번 도 C3 운지 보기" });

    const pointerDown = new Event("pointerdown", { bubbles: true });
    Object.defineProperty(pointerDown, "pointerId", { value: 23 });
    const pointerUp = new Event("pointerup", { bubbles: true });
    Object.defineProperty(pointerUp, "pointerId", { value: 23 });

    fireEvent(first, pointerDown);
    fireEvent(first, pointerUp);

    expect(props.onSustainEnd).toHaveBeenCalledWith("pointer:23");
    expect(props.onOneShot).toHaveBeenCalledWith(NOTES[0], expect.stringMatching(/^tap:C3:/));
  });
});
