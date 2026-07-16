import axe from "axe-core";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ClariminiApp } from "@/src/app/ClariminiApp";

describe("ClariminiApp accessibility", () => {
  it("has no serious or critical axe violations on the initial learning screen", async () => {
    const { container } = render(<ClariminiApp />);
    const results = await axe.run(container, {
      rules: {
        // jsdom has no layout or painted color information. Contrast is checked
        // separately against the production CSS tokens and in browser QA.
        "color-contrast": { enabled: false },
      },
    });

    const blockingViolations = results.violations.filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    );

    expect(blockingViolations).toEqual([]);
  });
});
