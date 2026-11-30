import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { ReactNode } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { MemoryRouter, type Location } from "react-router-dom";
import { ComposerProvider } from "../context/ComposerContext";
import { ColorModeProvider } from "../components/ui/color-mode";

interface ProviderOptions {
  route?: string | Partial<Location>;
  withComposer?: boolean;
}

type CustomRenderOptions = Omit<RenderOptions, "wrapper"> & ProviderOptions;

export function renderWithProviders(
  ui: React.ReactElement,
  {
    route = "/",
    withComposer = true,
    ...renderOptions
  }: CustomRenderOptions = {},
) {
  function Wrapper({ children }: { children: ReactNode }) {
    const app = withComposer ? (
      <ComposerProvider>{children}</ComposerProvider>
    ) : (
      children
    );

    return (
      <ChakraProvider value={defaultSystem}>
        <ColorModeProvider>
          <MemoryRouter initialEntries={[route]}>{app}</MemoryRouter>
        </ColorModeProvider>
      </ChakraProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}

export { screen } from "@testing-library/react";
export { default as userEvent } from "@testing-library/user-event";
