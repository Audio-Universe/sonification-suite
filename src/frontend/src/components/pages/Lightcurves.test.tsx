import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { coreAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import Lightcurves from "./Lightcurves";

describe("Light Curves", () => {
  it("loads suggestions and updates mission filters", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${coreAPI}/suggested-data/light_curves/`, () =>
        HttpResponse.json([
          {
            name: "Vega",
            description: "A bright main-sequence star.",
            ra: 279.2,
            dec: 38.7,
            file_ref: "vega-data-ref",
            category: "exoplanet",
          },
        ]),
      ),
    );

    renderWithProviders(<Lightcurves />, {
      route: "/planetaria/light-curves",
    });

    expect(await screen.findByText("Vega")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show filters" }));

    const tessFilter = screen.getByRole("checkbox", { name: "TESS" });
    expect(tessFilter).toBeChecked();
    await user.click(tessFilter);
    expect(tessFilter).not.toBeChecked();
  });
});
