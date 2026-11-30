import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "../../test/test-utils";
import { SummaryList } from "./SummaryList";

describe("SummaryList", () => {
  it("shows summary values and links downloadable files", () => {
    renderWithProviders(
      <SummaryList
        items={[
          {
            label: "Data",
            value: "Vega observations",
            downloadable: true,
            fileRef: "data ref/1",
          },
          {
            label: "Style",
            value: "Celestial",
            downloadable: false,
          },
        ]}
      />,
    );

    expect(screen.getByText("Vega observations")).toBeInTheDocument();
    expect(screen.getByText("Celestial")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download data" })).toHaveAttribute(
      "href",
      expect.stringContaining("file_ref=data%20ref%2F1"),
    );
    expect(
      screen.queryByRole("link", { name: "Download style" }),
    ).not.toBeInTheDocument();
  });
});
