import { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComposerProvider, useComposer } from "./ComposerContext";
import { Layer } from "../types/layers";

const initialLayer: Layer = {
  id: "layer-1",
  label: "Layer 1",
  dataName: "Kepler",
  dataRef: "data-1",
  reusedFromLayerId: null,
  refined: false,
  idColumn: null,
  styleRef: null,
  styleName: null,
  styleDescription: null,
  missingColumns: [],
  nonNumericColumns: [],
  insufficientColumns: null,
  volume: 1,
};

function wrapper({ children }: { children: ReactNode }) {
  return <ComposerProvider>{children}</ComposerProvider>;
}

describe("ComposerProvider", () => {
  it("updates a layer without replacing its other fields", () => {
    const { result } = renderHook(() => useComposer(), { wrapper });

    act(() => {
      result.current.setLayers([initialLayer]);
      result.current.updateLayer("layer-1", { styleName: "Piano" });
    });

    expect(result.current.layers).toEqual([
      { ...initialLayer, styleName: "Piano" },
    ]);
  });

  it("requires the provider when using the non-optional hook", () => {
    const { result } = renderHook(() => {
      try {
        return useComposer();
      } catch (error) {
        return error;
      }
    });

    expect(result.current).toBeInstanceOf(Error);
    expect(result.current).toMatchObject({
      message: "useComposer must be used within a ComposerProvider",
    });
  });
});
