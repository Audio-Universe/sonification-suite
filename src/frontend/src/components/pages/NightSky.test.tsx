import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { nightSkyAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import NightSky from "./NightSky";

function NavigationResult() {
  const { pathname, state } = useLocation();
  return (
    <output aria-label="Navigation result">
      {JSON.stringify({ pathname, state })}
    </output>
  );
}

describe("Night Sky", () => {
  it("submits observer coordinates and continues to Refine", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${nightSkyAPI}/get-stars/`, async ({ request }) => {
        expect(await request.json()).toMatchObject({
          latitude: "51.5",
          longitude: "-0.1",
          facing: "S",
        });
        return HttpResponse.json({ file_ref: "sky-data-ref" });
      }),
    );

    renderWithProviders(
      <Routes>
        <Route path="/planetaria" element={<Outlet />}>
          <Route path="night-sky" element={<NightSky />} />
          <Route path="refine" element={<NavigationResult />} />
        </Route>
      </Routes>,
      { route: "/planetaria/night-sky" },
    );

    await user.click(screen.getByRole("radio", { name: "Coordinates" }));
    await user.type(screen.getByLabelText("Latitude"), "51.5");
    await user.type(screen.getByLabelText("Longitude"), "-0.1");
    await user.selectOptions(screen.getByLabelText("Orientation"), "S");
    await user.click(
      screen.getByRole("button", { name: "Apply settings and continue" }),
    );

    const result = await screen.findByLabelText("Navigation result");
    expect(result).toHaveTextContent("/planetaria/refine");
    expect(result).toHaveTextContent('"dataName":"Custom Location"');
    expect(result).toHaveTextContent('"sourceDataRef":"sky-data-ref"');
    expect(result).toHaveTextContent('"soniType":"night_sky"');
  });
});
