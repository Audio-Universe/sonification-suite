import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import DataComposer from "./DataComposer";

describe("Data Composer layer workflow", () => {
  it("adds, duplicates, and deletes layers through the interface", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DataComposer />, { route: "/data-composer" });

    await user.click(
      screen.getByRole("button", { name: "Add your first layer" }),
    );
    expect(
      screen.getByRole("button", { name: "Duplicate Layer 1" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Duplicate Layer 1" }),
    );
    expect(
      screen.getByRole("button", { name: "Duplicate Layer 1 (Copy)" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Delete Layer 1 (Copy)" }),
    );
    expect(
      screen.queryByRole("button", { name: "Duplicate Layer 1 (Copy)" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Duplicate Layer 1" }),
    ).toBeInTheDocument();
  });
});
