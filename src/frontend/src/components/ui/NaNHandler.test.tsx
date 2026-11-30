import { useState } from "react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import NaNHandler, { type NanStrategy } from "./NaNHandler";

function ControlledNaNHandler() {
  const [strategy, setStrategy] = useState<NanStrategy>("silence");
  const [fillWith, setFillWith] = useState("min");

  return (
    <>
      <output aria-label="Missing-value settings">
        {strategy}:{fillWith}
      </output>
      <NaNHandler
        strategy={strategy}
        onStrategyChange={setStrategy}
        fillWith={fillWith}
        onFillWithChange={setFillWith}
      />
    </>
  );
}

describe("NaNHandler", () => {
  it("switches missing-value strategies and reveals fill options", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ControlledNaNHandler />);

    await user.click(screen.getByRole("radio", { name: /Fill with/ }));
    expect(screen.getByLabelText("Missing-value settings")).toHaveTextContent(
      "fill:min",
    );
    expect(screen.getAllByText("Minimum").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("radio", { name: /Interpolate/ }));
    expect(screen.getByLabelText("Missing-value settings")).toHaveTextContent(
      "interpolate:min",
    );
  });
});
