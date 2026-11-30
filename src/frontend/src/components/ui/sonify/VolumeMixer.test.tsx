import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "../../../test/test-utils";
import type { Layer } from "../../../types/layers";
import VolumeMixer from "./VolumeMixer";

describe("VolumeMixer", () => {
  it("renders a labeled slider with the current volume for each layer", () => {
    const layer: Layer = {
      id: "layer-1",
      label: "Piano",
      dataName: "Vega",
      dataRef: "data-ref",
      reusedFromLayerId: null,
      refined: true,
      idColumn: null,
      styleRef: "style-ref",
      styleName: "Celestial",
      styleDescription: null,
      missingColumns: [],
      nonNumericColumns: [],
      insufficientColumns: null,
      volume: 0.5,
    };
    renderWithProviders(
      <VolumeMixer
        layers={[layer]}
        onLayerVolumeChange={() => undefined}
      />,
    );

    expect(screen.getByText("50%")).toBeInTheDocument();
    const slider = screen.getByRole("slider", { hidden: true });
    const labelId = slider.getAttribute("aria-labelledby");
    if (!labelId) {
      throw new Error("Volume slider must reference its accessible label.");
    }
    const label = document.getElementById(labelId);
    if (!label) {
      throw new Error("Volume slider label must be present in the document.");
    }
    expect(label).toHaveTextContent("Piano volume");
    expect(slider).toHaveAttribute("aria-valuenow", "50");
  });
});
