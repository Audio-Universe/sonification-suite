import { Button } from "@chakra-ui/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { Tooltip } from "./Tooltip";

describe("Tooltip", () => {
  it("shows explanatory text on hover and omits it when disabled", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <Tooltip content="More information">
          <Button>Help</Button>
        </Tooltip>
        <Tooltip content="Unavailable help" disabled>
          <Button>Disabled tooltip</Button>
        </Tooltip>
      </>,
    );

    await user.hover(screen.getByRole("button", { name: "Help" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "More information",
    );
    await user.hover(screen.getByRole("button", { name: "Disabled tooltip" }));
    expect(screen.queryByText("Unavailable help")).not.toBeInTheDocument();
  });
});
