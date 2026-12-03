// Skin Tone Brush — a Safelight extension.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 or later;
// see LICENSE.

// The brush's dabs: captured in source-UV with the brush settings frozen at
// paint time. Core's brush helpers space them and lay Shift+click lines; the
// first dab of each stroke carries `strokeStart`, so core caps each stroke's
// opacity on its own and stacks the strokes.

import type { BrushDab, BrushSettings as OfficialBrush } from "./safelight";

export interface Point {
  x: number;
  y: number;
}

/** The brush a dab is stamped with: size is a radius in image-height units,
 *  the rest 0 to 1. */
export interface BrushSettings {
  brushSize: number;
  brushFeather: number;
  brushOpacity: number;
  brushFlow: number;
  brushErase: boolean;
}

export interface Dab extends BrushDab {
  opacity: number;
  flow: number;
}

/** A dab of `brush` without its place, as core's lineDabs takes it. */
export function dabStyle(brush: BrushSettings, altKey: boolean): Omit<Dab, "x" | "y" | "strokeStart"> {
  return {
    radius: brush.brushSize,
    erase: altKey || brush.brushErase,
    feather: brush.brushFeather,
    opacity: brush.brushOpacity,
    flow: brush.brushFlow,
  };
}

export function makeDab(p: Point, brush: BrushSettings, altKey: boolean, strokeStart: boolean): Dab {
  return { x: p.x, y: p.y, ...dabStyle(brush, altKey), ...(strokeStart ? { strokeStart: true } : {}) };
}

const STORE_KEY = { size: "brushSize", feather: "brushFeather", opacity: "brushOpacity", flow: "brushFlow" } as const;

/** The brush as core's brush controls and shortcuts hold it. */
export function officialBrush(s: BrushSettings): OfficialBrush {
  return { size: s.brushSize, feather: s.brushFeather, opacity: s.brushOpacity, flow: s.brushFlow };
}

/** The store patch for settings core's brush controls or shortcuts hand back. */
export function brushPatch(o: Partial<OfficialBrush>): Partial<BrushSettings> {
  const patch: Partial<BrushSettings> = {};
  for (const key of Object.keys(STORE_KEY) as (keyof OfficialBrush)[]) {
    const value = o[key];
    if (value !== undefined) patch[STORE_KEY[key]] = value;
  }
  return patch;
}
