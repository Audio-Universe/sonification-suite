import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { PlotDialog } from "./PlotDialog";

describe("PlotDialog", () => {
  it("shows a loaded plot and reports close requests", async () => {
    const user = userEvent.setup();
    const setOpen = vi.fn();
    renderWithProviders(
      <PlotDialog
        open
        setOpen={setOpen}
        title="Light curve plot"
        loadingPlot={false}
        image="data:image/svg+xml;base64,cGxvdA=="
      />,
    );

    expect(
      screen.getByRole("img", { name: "Light curve plot" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(setOpen).toHaveBeenCalledWith(false);
  });

  it("shows loading feedback while the plot is being generated", () => {
    renderWithProviders(
      <PlotDialog
        open
        setOpen={vi.fn()}
        title="Light curve plot"
        loadingPlot
      />,
    );

    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
