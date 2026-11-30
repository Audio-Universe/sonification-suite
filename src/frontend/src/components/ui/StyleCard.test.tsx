import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import StyleCard from "./StyleCard";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("StyleCard", () => {
  it("shows style details and activates the style from the keyboard", async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    renderWithProviders(
      <StyleCard
        title="Celestial"
        description="A bright, clear preset."
        gradientClass="gradient-aurora"
        onActivate={onActivate}
      />,
    );

    await user.click(screen.getByRole("button", { name: "info" }));
    expect(await screen.findByText("A bright, clear preset.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));

    const selectButton = screen.getByRole("button", {
      name: "Select Celestial style",
    });
    selectButton.focus();
    await user.keyboard("{Enter}");
    expect(onActivate).toHaveBeenCalledOnce();
  });

  it("starts and stops an audio preview", async () => {
    const user = userEvent.setup();
    const pause = vi.fn();
    const play = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal(
      "Audio",
      vi.fn().mockImplementation(() => ({
        pause,
        play,
        onended: null,
        currentTime: 0,
      })),
    );

    renderWithProviders(
      <StyleCard
        title="Celestial"
        description="Preset"
        gradientClass="gradient-aurora"
        onActivate={vi.fn()}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Preview Celestial Style" }),
    );
    expect(play).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Stop Preview" }));
    expect(pause).toHaveBeenCalledOnce();
  });
});
