import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "../../../test/test-utils";
import type { Layer } from "../../../types/layers";
import ValidationBadges from "./ValidationBadges";

const baseLayer: Layer = {
  id: "layer-a",
  label: "Layer A",
  dataName: "Vega",
  dataRef: "data-ref",
  reusedFromLayerId: null,
  refined: false,
  idColumn: null,
  styleRef: "style-ref",
  styleName: "Celestial",
  styleDescription: null,
  missingColumns: ["flux"],
  nonNumericColumns: ["time"],
  insufficientColumns: { style: 4, data: 2 },
  volume: 1,
};

describe("ValidationBadges", () => {
  it("announces validation activity and actionable problems", () => {
    const { rerender } = renderWithProviders(
      <ValidationBadges layer={baseLayer} validating />,
    );

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Validating data...")).toBeInTheDocument();

    rerender(<ValidationBadges layer={baseLayer} validating={false} />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "false");
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(/requires column flux/);
    expect(status).toHaveTextContent(/time contains non-numeric data/);
    expect(status).toHaveTextContent(/only has 2/);
  });
});
