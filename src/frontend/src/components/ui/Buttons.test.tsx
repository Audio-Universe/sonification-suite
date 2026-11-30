import { Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import {
  BackButton,
  HomeButton,
  PlotButton,
  SonifyButton,
} from "./Buttons";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";

function CurrentPath() {
  return <output aria-label="Current path">{useLocation().pathname}</output>;
}

describe("navigation and action buttons", () => {
  it("uses the back-button fallback and navigates home", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route
          path="*"
          element={
            <>
              <BackButton fallbackPath="/previous" />
              <HomeButton />
              <CurrentPath />
            </>
          }
        />
      </Routes>,
      { route: "/current" },
    );

    await user.click(screen.getByRole("button", { name: "Go back" }));
    expect(screen.getByLabelText("Current path")).toHaveTextContent("/previous");
    await user.click(screen.getByRole("button", { name: "Home button" }));
    expect(screen.getByLabelText("Current path")).toHaveTextContent("/");
  });

  it("passes sonification data and the selected light curve to callbacks", async () => {
    const user = userEvent.setup();
    const onSonify = vi.fn();
    const onPlot = vi.fn();
    const lightcurve = {
      id: "curve-1",
      mission: "TESS",
      exposure: 20,
      pipeline: "SPOC",
      year: 2024,
      period: "sector 1",
      dataURI: "data-ref",
    };
    renderWithProviders(
      <>
        <SonifyButton dataURI="data-ref" onClick={onSonify} />
        <PlotButton item={lightcurve} onClick={onPlot} />
        <SonifyButton dataURI="ignored" dummy onClick={onSonify} />
        <PlotButton item={lightcurve} dummy onClick={onPlot} />
      </>,
    );

    await user.click(screen.getAllByRole("button", { name: /Sonify/ })[0]);
    await user.click(screen.getAllByRole("button", { name: /View Plot/ })[0]);

    expect(onSonify).toHaveBeenCalledWith("data-ref");
    expect(onPlot).toHaveBeenCalledWith(lightcurve);
    expect(onSonify).toHaveBeenCalledTimes(1);
    expect(onPlot).toHaveBeenCalledTimes(1);
  });
});
