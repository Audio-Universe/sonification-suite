import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../../test/test-utils";
import {
  LayerContent,
  LayerDownloads,
  SummaryList,
  type LayerSummary,
} from "./SummaryComponents";

const summary: LayerSummary = {
  layerLabel: "Layer A",
  layerID: "layer-a",
  description: "Stars play in order.",
  dataName: "Vega",
  styleName: "Custom",
  dataRef: "data-ref",
  styleRef: "style-ref",
  volume: 0.8,
};

describe("sonification summary components", () => {
  it("shows coordinate details and opens the custom style editor", async () => {
    const user = userEvent.setup();
    const handleEditStyle = vi.fn();
    renderWithProviders(
      <LayerContent
        summary={summary}
        altAz={["45.56", "123.45"]}
        customOrder
        handleEditStyle={handleEditStyle}
      />,
    );

    expect(screen.getByText("Stars play in your chosen order")).toBeInTheDocument();
    expect(screen.getByText("45.5600°")).toBeInTheDocument();
    expect(screen.getByText("123.4500°")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Edit/ }));
    expect(handleEditStyle).toHaveBeenCalledWith("style-ref", "layer-a");
  });

  it("links available data, style, and mapping table downloads", () => {
    renderWithProviders(
      <LayerDownloads
        summary={summary}
        layerIndex={0}
        layerLabel="Layer A"
        soniReady
        audioKey="mix-1"
        audioSystem="stereo"
      />,
    );

    expect(screen.getByRole("link", { name: /Data/ })).toHaveAttribute(
      "href",
      expect.stringContaining("data-ref"),
    );
    expect(screen.getByRole("link", { name: /Style/ })).toHaveAttribute(
      "href",
      expect.stringContaining("style-ref"),
    );
    expect(screen.getByRole("link", { name: /Mapping table/ })).toHaveAttribute(
      "href",
      expect.stringContaining("mapping_table_1.csv"),
    );
  });

  it("shows a labelled summary for a sonified layer", () => {
    renderWithProviders(
      <SummaryList
        summaries={[summary]}
        altAz={null}
        handleEditStyle={vi.fn()}
        soniReady={false}
        audioKey="mix-1"
        audioSystem="stereo"
        customOrder
      />,
    );

    expect(screen.getByText("Summary")).toBeInTheDocument();
    expect(screen.getByText("Vega")).toBeInTheDocument();
    expect(screen.getByText("Stars play in your chosen order")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Mapping table" }),
    ).toBeDisabled();
  });
});
