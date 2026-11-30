import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { coreAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import Style from "./Style";

function NavigationResult() {
  const { pathname, state } = useLocation();
  return (
    <output aria-label="Navigation result">
      {JSON.stringify({ pathname, state })}
    </output>
  );
}

describe("Style", () => {
  it("loads preset styles and passes the selected style to Sonify", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${coreAPI}/styles/light_curves`, () =>
        HttpResponse.json([
          {
            name: "Celestial",
            description: "A preset for bright, clear tones.",
            file_ref: "celestial-style-ref",
          },
        ]),
      ),
      http.get(`${coreAPI}/get-inputs/`, () => HttpResponse.json([])),
      http.get(`${coreAPI}/get-outputs/`, () => HttpResponse.json([])),
      http.get(`${coreAPI}/sound_info/`, () => HttpResponse.json([])),
    );

    renderWithProviders(
      <Routes>
        <Route path="/planetaria" element={<Outlet />}>
          <Route path="light-curves" element={<Outlet />}>
            <Route path="style" element={<Style />} />
            <Route path="sonify" element={<NavigationResult />} />
          </Route>
        </Route>
      </Routes>,
      {
        route: {
          pathname: "/planetaria/light-curves/style",
          state: {
            dataName: "Vega",
            dataRef: "refined-data-ref",
            soniType: "light_curves",
          },
        },
      },
    );

    await user.click(
      await screen.findByRole("button", { name: "Select Celestial style" }),
    );

    const result = await screen.findByLabelText("Navigation result");
    expect(result).toHaveTextContent("/planetaria/light-curves/sonify");
    expect(result).toHaveTextContent('"styleRef":"celestial-style-ref"');
    expect(result).toHaveTextContent('"styleName":"Celestial"');
    expect(result).toHaveTextContent('"dataRef":"refined-data-ref"');
  });
});
