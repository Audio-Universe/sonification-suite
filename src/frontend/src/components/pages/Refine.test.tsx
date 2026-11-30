import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { apiUrl, lightCurvesAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import Refine from "./Refine";

function NavigationResult() {
  const { pathname, state } = useLocation();
  return (
    <output aria-label="Navigation result">
      {JSON.stringify({ pathname, state })}
    </output>
  );
}

describe("Refine", () => {
  it("skips unchanged light-curve refinement and keeps the returned data reference", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${apiUrl}/light-curves/plot/`, () =>
        HttpResponse.json({ image: "cGxvdA==" }),
      ),
      http.post(`${lightCurvesAPI}/get-range-and-nans/`, () =>
        HttpResponse.json({ range: [0, 100], has_nans: false }),
      ),
      http.post(
        `${lightCurvesAPI}/save-refined/`,
        async ({ request }) => {
          expect(await request.json()).toMatchObject({
            data_name: "Vega",
            file_ref: "original-data-ref",
            new_range: [0, 100],
          });
          return HttpResponse.json({ file_ref: "refined-data-ref" });
        },
      ),
    );

    renderWithProviders(
      <Routes>
        <Route path="/planetaria" element={<Outlet />}>
          <Route path="light-curves" element={<Outlet />}>
            <Route path="refine" element={<Refine />} />
            <Route path="style" element={<NavigationResult />} />
          </Route>
        </Route>
      </Routes>,
      {
        route: {
          pathname: "/planetaria/light-curves/refine",
          state: {
            dataName: "Vega",
            sourceDataRef: "original-data-ref",
            soniType: "light_curves",
          },
        },
      },
    );

    const skipButtons = await screen.findAllByRole(
      "button",
      { name: /Skip/ },
      { timeout: 10000 },
    );
    await user.click(skipButtons[0]);

    const result = await screen.findByLabelText("Navigation result");
    expect(result).toHaveTextContent("/planetaria/light-curves/style");
    expect(result).toHaveTextContent('"dataRef":"refined-data-ref"');
    expect(result).toHaveTextContent('"soniType":"light_curves"');
  });
});
