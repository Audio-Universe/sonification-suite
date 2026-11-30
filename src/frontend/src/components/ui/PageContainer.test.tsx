import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "../../test/test-utils";
import PageContainer from "./PageContainer";

describe("PageContainer accessibility", () => {
  it("provides a skip link and has no automated accessibility violations", async () => {
    const { container } = renderWithProviders(
      <PageContainer nav={false}>
        <h1>Example page</h1>
        <button type="button">Continue</button>
      </PageContainer>,
    );

    expect(
      screen.getByRole("link", { name: "Skip to content" }),
    ).toBeInTheDocument();
    expect((await axe(container)).violations).toHaveLength(0);
  });
});
