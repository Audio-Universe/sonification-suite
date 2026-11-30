import { Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { NavDrawer } from "./NavDrawer";

function CurrentPath() {
  return <output aria-label="Current path">{useLocation().pathname}</output>;
}

describe("NavDrawer", () => {
  it("opens the navigation drawer and follows the Home link", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route
          path="*"
          element={
            <>
              <NavDrawer />
              <CurrentPath />
            </>
          }
        />
      </Routes>,
      { route: "/planetaria" },
    );

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(await screen.findByRole("link", { name: "Home" }));

    expect(screen.getByLabelText("Current path")).toHaveTextContent("/");
  });
});
