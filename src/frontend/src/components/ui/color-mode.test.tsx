import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import {
  ColorModeButton,
  ColorModeProvider,
  DarkMode,
  LightMode,
  useColorModeValue,
} from "./color-mode";

function ColorModeProbe() {
  return <output aria-label="Current color mode">{useColorModeValue("light", "dark")}</output>;
}

describe("color mode controls", () => {
  it("toggles the selected color mode", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ColorModeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
        storageKey="test-color-mode"
      >
        <ColorModeProbe />
        <ColorModeButton />
      </ColorModeProvider>,
    );

    expect(screen.getByLabelText("Current color mode")).toHaveTextContent(
      "light",
    );
    await user.click(
      await screen.findByRole("button", { name: "Toggle color mode" }),
    );
    expect(screen.getByLabelText("Current color mode")).toHaveTextContent(
      "dark",
    );
  });

  it("provides explicit light and dark mode wrappers", () => {
    const { container } = renderWithProviders(
      <>
        <LightMode data-testid="light">Light content</LightMode>
        <DarkMode data-testid="dark">Dark content</DarkMode>
      </>,
    );

    expect(container.querySelector(".chakra-theme.light")).toHaveTextContent(
      "Light content",
    );
    expect(container.querySelector(".chakra-theme.dark")).toHaveTextContent(
      "Dark content",
    );
  });
});
