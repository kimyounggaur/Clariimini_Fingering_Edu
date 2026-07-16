import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FingeringDiagram } from "@/src/components/FingeringDiagram";
import { getFingerChanges, getNoteById } from "@/src/data/fingerings";

describe("FingeringDiagram", () => {
  it("renders the displayed note data and the release ring from one source", () => {
    const changes = getFingerChanges("C3", "D3");
    const { container } = render(
      <FingeringDiagram note={getNoteById("D3")} changes={changes} animationKey="1" />,
    );

    expect(container.querySelectorAll(".diagram-key.is-pressed")).toHaveLength(6);
    expect(container.querySelectorAll(".diagram-key.is-open")).toHaveLength(3);
    expect(container.querySelectorAll(".diagram-key-group.is-release")).toHaveLength(1);
    expect(changes[0].fingerId).toBe("R4");
  });

  it("keeps both natural-note rocker states open", () => {
    const { container } = render(
      <FingeringDiagram note={getNoteById("C4")} changes={[]} animationKey="2" />,
    );
    const openKeys = [...container.querySelectorAll(".diagram-key.is-open")];
    expect(openKeys).toHaveLength(8);
  });
});
