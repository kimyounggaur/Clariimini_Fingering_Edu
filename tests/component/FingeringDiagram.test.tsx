import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FingeringDiagram } from "@/src/components/FingeringDiagram";
import { getFingerChanges } from "@/src/data/fingerings";
import { getFingeringById, getPitchForFingering } from "@/src/data/noteCatalog";

describe("FingeringDiagram", () => {
  it("renders the displayed fingering and release ring from one source", () => {
    const from = getFingeringById("low-c4");
    const to = getFingeringById("low-d4");
    const changes = getFingerChanges(from, to);
    const { container } = render(
      <FingeringDiagram fingering={to} pitch={getPitchForFingering(to)} changes={changes} animationKey="1" />,
    );
    expect(container.querySelectorAll(".diagram-key.is-pressed")).toHaveLength(6);
    expect(container.querySelectorAll(".diagram-key.is-open")).toHaveLength(3);
    expect(container.querySelectorAll(".diagram-key-group.is-release")).toHaveLength(1);
    expect(changes[0].fingerId).toBe("R4");
  });

  it("shows the joined rocker state for chromatic fingerings", () => {
    const fingering = getFingeringById("chromatic-cs4-v1");
    const { container } = render(
      <FingeringDiagram fingering={fingering} pitch={getPitchForFingering(fingering)} changes={[]} animationKey="2" />,
    );
    expect(container.querySelector(".diagram-rocker")).toBeInTheDocument();
    expect(container.querySelectorAll(".diagram-rocker__half.is-pressed")).toHaveLength(1);
    expect(fingering.fingers.SHARP).toBe(1);
    expect(fingering.fingers.FLAT).toBe(0);
  });
});
