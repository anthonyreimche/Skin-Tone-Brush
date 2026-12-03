// The panel against the fake API: the sliders write the photo's edit, the
// brush row arms the brush and clears the mask, and the brush's own settings
// show while it is on.

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { SkinPanel } from "../src/Panel";
import { PARAM, SLIDERS } from "../src/params";
import { store } from "../src/store";
import { fakeApi, type Rig } from "./support/fake-api";

let rig: Rig;

function mount(initial: Record<string, unknown> = {}) {
  rig = fakeApi(initial);
  activate(rig.api);
  return render(<SkinPanel />);
}

const painted = { [PARAM.mask]: [{ x: 0.5, y: 0.5, radius: 0.1, erase: false, feather: 0.5, opacity: 1, flow: 1, strokeStart: true }], [PARAM.maskOn]: 1 };

beforeEach(() => cleanup());
afterEach(() => deactivate());

describe("the panel", () => {
  it("shows the four sliders at their defaults", () => {
    const { container } = mount();
    expect(rig.sliders(container).map((s) => [s.label, s.value, s.min, s.max, s.defaultValue])).toEqual(
      SLIDERS.map((s) => [s.label, s.default, s.min, s.max, s.default]),
    );
  });

  it("writes a slider as it moves and commits the drag on release", () => {
    const { container } = mount();
    const texture = rig.sliders(container).find((s) => s.label === "Texture");
    act(() => texture?.onChange(40));
    expect(rig.params()[PARAM.textureAmount]).toBe(40);
    expect(rig.commits).toEqual([]);
    act(() => texture?.onCommit?.());
    expect(rig.commits).toEqual(["Skin Texture"]);
    expect(rig.sliders(container).find((s) => s.label === "Texture")?.value).toBe(40);
  });

  it("arms the brush and turns it off again", () => {
    mount();
    fireEvent.click(screen.getByText("Paint"));
    expect(store().getState().armed).toBe(true);
    expect(rig.tool()).not.toBeNull();
    fireEvent.click(screen.getByText("Done"));
    expect(store().getState().armed).toBe(false);
  });

  it("names the shortcut on the Paint button", () => {
    mount();
    expect(screen.getByText("Paint").getAttribute("title")).toContain("Paint over skin (Shift+K)");
  });

  it("explains where the sliders act in tooltips, not panel text", () => {
    mount();
    expect(screen.queryByText("Nothing painted")).toBeNull();
    expect(screen.queryByText(/act only where you paint/)).toBeNull();
    expect(screen.getByText("Paint").getAttribute("title")).toContain("the sliders act only where you paint");
    cleanup();
    deactivate();
    mount(painted);
    expect(screen.queryByText("Painted")).toBeNull();
    expect(screen.getByText("Paint").getAttribute("title")).toBe("Paint over skin (Shift+K)");
  });

  it("leaves the brush shortcuts' tooltips to core's brush controls", () => {
    mount();
    fireEvent.click(screen.getByText("Paint"));
    expect(screen.queryByTitle(/erase/i)).toBeNull();
    expect(screen.queryByTitle(/size/)).toBeNull();
  });

  it("keeps the sliders on their whole steps when a value is typed", () => {
    const { container } = mount();
    const smoothing = rig.sliders(container).find((s) => s.label === "Smoothing");
    act(() => smoothing?.onChange(37.25));
    expect(rig.params()[PARAM.smoothing]).toBe(37);
    expect(rig.sliders(container).find((s) => s.label === "Smoothing")?.value).toBe(37);
  });

  it("stores a typed value outside the range at the range's end", () => {
    const { container } = mount();
    const texture = rig.sliders(container).find((s) => s.label === "Texture");
    act(() => texture?.onChange(999));
    expect(rig.params()[PARAM.textureAmount]).toBe(150);
    const smoothing = rig.sliders(container).find((s) => s.label === "Smoothing");
    act(() => smoothing?.onChange(-12));
    expect(rig.params()[PARAM.smoothing]).toBe(0);
  });

  it("pads its body as the core panels do", () => {
    const { container } = mount();
    expect((container.firstElementChild as HTMLElement).style.padding).toBe("12px");
  });

  it("shows a stored value off the step on the step", () => {
    const { container } = mount({ [PARAM.textureSize]: 62.6 });
    expect(rig.sliders(container).find((s) => s.label === "Texture size")?.value).toBe(63);
  });

  it("clears the mask, and offers to only when there is paint", () => {
    mount();
    expect((screen.getByText("Clear") as HTMLButtonElement).disabled).toBe(true);
    cleanup();
    deactivate();
    mount(painted);
    const clear = screen.getByText("Clear") as HTMLButtonElement;
    expect(clear.disabled).toBe(false);
    fireEvent.click(clear);
    expect(rig.params()[PARAM.mask]).toEqual([]);
    expect(rig.params()[PARAM.maskOn]).toBe(0);
    expect(rig.commits).toEqual(["Clear Skin Brush"]);
  });

  it("shows core's brush controls while it is on, with the brush's settings and Show mask beside Erase", () => {
    const { container } = mount();
    expect(rig.brushControls()).toBeNull();
    fireEvent.click(screen.getByText("Paint"));
    const controls = rig.brushControls();
    expect(controls?.settings).toEqual({ size: 0.07, feather: 0.4, opacity: 0.9, flow: 0.8 });
    expect(controls?.erase).toBe(false);
    expect(rig.sliders(container).map((s) => s.label)).toEqual(SLIDERS.map((s) => s.label));
    expect(screen.getByText("Show mask")).toBeTruthy();
    fireEvent.click(screen.getByText("Done"));
    expect(rig.brushControls()).toBeNull();
  });

  it("sets the brush from its controls and previews the size while one is dragged", () => {
    mount();
    fireEvent.click(screen.getByText("Paint"));
    const controls = () => {
      const c = rig.brushControls();
      if (!c) throw new Error("no brush controls");
      return c;
    };
    act(() => {
      controls().onChange({ ...controls().settings, size: 0.2 });
      controls().onPreview?.(true);
    });
    expect(store().getState().brushSize).toBeCloseTo(0.2, 9);
    expect(store().getState().brushPreview).toBe(true);
    expect(controls().settings.size).toBeCloseTo(0.2, 9);
    act(() => controls().onPreview?.(false));
    expect(store().getState().brushPreview).toBe(false);
    expect(rig.commits).toEqual([]);
  });

  it("switches Erase and Show mask", () => {
    mount();
    fireEvent.click(screen.getByText("Paint"));
    act(() => rig.brushControls()?.onEraseChange?.(true));
    expect(store().getState().brushErase).toBe(true);
    expect(rig.brushControls()?.erase).toBe(true);
    const showMask = screen.getByText("Show mask").querySelector("input") as HTMLInputElement;
    expect(showMask.checked).toBe(true);
    fireEvent.click(showMask);
    expect(store().getState().showMask).toBe(false);
  });

  it("turns the brush off when another tool takes the canvas", () => {
    mount();
    fireEvent.click(screen.getByText("Paint"));
    act(() => rig.takeCanvas());
    expect(store().getState().armed).toBe(false);
  });

  it("names no other program anywhere it shows", () => {
    const { container } = mount();
    fireEvent.click(screen.getByText("Paint"));
    const text = container.textContent ?? "";
    for (const name of ["Photoshop", "Lightroom", "darktable", "GIMP", "Capture One"]) expect(text).not.toContain(name);
  });
});
