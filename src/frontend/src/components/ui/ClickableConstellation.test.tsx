import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { ClickableConstellation, type Star } from "./ClickableConstellation";

describe("ClickableConstellation", () => {
  it("adds and removes a clicked star from the playback order", async () => {
    const user = userEvent.setup();
    const onOrderChange = vi.fn();
    const stars: Star[] = [
      { id: 1, ra: 10, dec: 5, display_name: "Vega" },
      { id: 2, ra: 20, dec: 15, display_name: "Altair" },
    ];
    const { rerender } = renderWithProviders(
      <ClickableConstellation
        stars={stars}
        lines={[[1, 2]]}
        order={[]}
        onOrderChange={onOrderChange}
      />,
    );

    const vega = screen.getByRole("button", { name: "Vega" });
    await user.click(vega);
    expect(onOrderChange).toHaveBeenLastCalledWith([1]);

    rerender(
      <ClickableConstellation
        stars={stars}
        lines={[[1, 2]]}
        order={[1]}
        onOrderChange={onOrderChange}
      />,
    );
    expect(screen.getByRole("button", { name: /Vega, position 1/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: /Vega, position 1/ }));
    expect(onOrderChange).toHaveBeenLastCalledWith([]);
  });
});
