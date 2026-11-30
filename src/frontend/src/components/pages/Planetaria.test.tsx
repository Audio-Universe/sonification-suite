import { describe, expect, it } from "vitest";
import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import Planetaria from "./Planetaria";

function CurrentPath() {
  const { pathname } = useLocation();
  return <output aria-label="Current path">{pathname}</output>;
}

describe("Planetaria", () => {
  it("navigates to a sonification area when its card is activated", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/planetaria" element={<Outlet />}>
          <Route
            index
            element={
              <>
                <Planetaria />
                <CurrentPath />
              </>
            }
          />
          <Route path="light-curves" element={<CurrentPath />} />
        </Route>
      </Routes>,
      { route: "/planetaria" },
    );

    await user.click(screen.getByRole("button", { name: /Light Curves/ }));

    expect(screen.getByLabelText("Current path")).toHaveTextContent(
      "/planetaria/light-curves",
    );
  });
});
