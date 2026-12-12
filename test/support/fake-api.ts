// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The develop store is a zustand store holding the photo's param bag, so the
// panel and the overlay re-render when it changes, and each commitEdit is
// recorded. Core's Slider, BrushControls and BrushMaskTint are stubs that
// keep the props they were last drawn with, so a test can drive a drag and its
// release. The UI kit pieces are plain DOM. The canvas tool is held by whoever set it last, as core's is,
// and the overlay mapping is a 400 × 200 image at the overlay's origin.

import * as React from "react";
import { create } from "zustand";
import type {
  BrushControlsProps,
  BrushDab,
  BrushDabStyle,
  BrushPoint,
  ButtonProps,
  CanvasTool,
  DevelopOverlayState,
  KeyActionContribution,
  PanelContribution,
  ProcessingStageContribution,
  RowProps,
  SafelightAPI,
  SliderProps,
  StackProps,
  ToggleProps,
} from "../../src/safelight";
import { EXT_ID } from "../../src/params";

/** The members of SafelightAPI this fake implements, typed against the real thing. */
type FakeMembers = Pick<
  SafelightAPI,
  | "version"
  | "extensionId"
  | "react"
  | "registerPanel"
  | "registerProcessingStage"
  | "unregisterProcessingStage"
  | "registerKeybinding"
  | "i18n"
> & {
  navigation: Pick<SafelightAPI["navigation"], "current">;
  components: Pick<SafelightAPI["components"], "Slider">;
  develop: Pick<
    SafelightAPI["develop"],
    | "setCanvasTool"
    | "useCanvasToolHeld"
    | "setCanvasCursor"
    | "useDevelopOverlay"
    | "brush"
    | "BrushCursor"
    | "BrushControls"
    | "BrushMaskTint"
    | "framePoint"
  >;
  ui: Pick<SafelightAPI["ui"], "Button" | "Row" | "Stack" | "Toggle">;
  stores: Pick<SafelightAPI["stores"], "create" | "useDevelopStore">;
  keybindings: Pick<SafelightAPI["keybindings"], "getBinding">;
};

export interface FakeDevelop {
  photoId: string | null;
  paramBag: Record<string, unknown>;
  setDynParam(key: string, value: unknown): void;
  setDynParams(patch: Record<string, unknown>): void;
  commitEdit(label: string, options?: { detail?: string }): Promise<void>;
}

export const IMAGE = { w: 400, h: 200 };

/** The official brush's defaults as the fake hands them out; not the extension's own. */
export const BRUSH_DEFAULTS = Object.freeze({ size: 0.07, feather: 0.4, opacity: 0.9, flow: 0.8 });

type BrushSetting = keyof typeof BRUSH_DEFAULTS;

// A stand-in for core's step table: one step up per setting, enough to show
// the extension hands its settings to core and applies what comes back.
const BRUSH_STEPS: Record<string, { key: BrushSetting; by: number }> = {
  "brush.larger": { key: "size", by: 0.01 },
  "brush.smaller": { key: "size", by: -0.01 },
  "brush.featherUp": { key: "feather", by: 0.05 },
  "brush.opacityUp": { key: "opacity", by: 0.1 },
  "brush.flowUp": { key: "flow", by: 0.1 },
};

function stepBrush(action: string, brush: Partial<Record<BrushSetting, number>>) {
  const s = BRUSH_STEPS[action];
  const now = s ? brush[s.key] : undefined;
  return s && now !== undefined ? { key: s.key, value: now + s.by } : null;
}

// Core's stroke spacing, Masking's: a quarter of the radius, round on screen.
const SPACING = 0.25;
const onScreen = (a: BrushPoint, b: BrushPoint, aspect: number) => Math.hypot((b.x - a.x) * aspect, b.y - a.y);

function shouldStamp(last: BrushPoint | null, cur: BrushPoint, size: number, aspect: number, spacing = SPACING): boolean {
  return last === null || onScreen(last, cur, aspect) >= size * spacing;
}

function lineDabs<D extends BrushDabStyle>(from: BrushPoint, to: BrushPoint, dab: D, aspect: number, spacing = SPACING) {
  const { tip, ...rest } = dab;
  const steps = Math.max(1, Math.ceil(onScreen(from, to, aspect) / (dab.radius * spacing)));
  const dabs: (Omit<D, "tip"> & BrushPoint & Pick<BrushDab, "strokeStart" | "tip">)[] = [];
  for (let i = 1; i <= steps; i++) {
    const at = { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
    dabs.push(i === 1 ? { ...rest, ...at, strokeStart: true, ...(tip === undefined ? {} : { tip }) } : { ...rest, ...at });
  }
  return dabs;
}

export interface BrushCursorSeen {
  at: { x: number; y: number } | "centre" | null;
  size: number;
  feather: number;
  erase?: boolean;
}

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  keybindings: KeyActionContribution[];
  /** The photo's param bag, by qualified key, without defaults. */
  params(): Readonly<Record<string, unknown>>;
  /** The labels of the undo steps the extension made, in order. */
  commits: string[];
  commitDetails: (string | undefined)[];
  /** The latest props of each slider drawn in `root`, in document order. */
  sliders(root: ParentNode): SliderProps[];
  unregistered: string[];
  /** The canvas tool this extension holds now, or null. */
  tool(): CanvasTool | null;
  /** Another tool (crop, masks) takes the canvas. */
  takeCanvas(): void;
  /** What the official brush ring was last drawn with, if it is showing. */
  brushCursor(): BrushCursorSeen | null;
  /** The canvas cursors asked for and not yet released, the latest last. */
  cursors: string[];
  /** How often the extension asked core's stroke helpers. */
  strokeHelperCalls: { shouldStamp: number; lineDabs: number };
  /** The props core's brush settings were last drawn with, while they show. */
  brushControls(): BrushControlsProps | null;
  /** The dabs core's painted-area tint was last drawn with, while it shows. */
  maskTint(): readonly BrushDab[] | null;
  develop: { setState(patch: Partial<FakeDevelop>): void };
  ui: { setState(patch: { activeModule: string }): void };
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

export function fakeApi(
  initial: Record<string, unknown> = {},
  { language = "en", messages = {} as Record<string, string> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const keybindings: KeyActionContribution[] = [];
  const commits: string[] = [];
  const commitDetails: (string | undefined)[] = [];
  const unregistered: string[] = [];
  const cursors: string[] = [];
  const strokeHelperCalls = { shouldStamp: 0, lineDabs: 0 };
  const sliderProps = new Map<number, SliderProps>();
  let nextSlider = 0;
  let cursorSeen: BrushCursorSeen | null = null;
  let controlsSeen: BrushControlsProps | null = null;
  let tintSeen: readonly BrushDab[] | null = null;

  function BrushCursor(props: BrushCursorSeen) {
    cursorSeen = props.at === null ? null : { ...props };
    return null;
  }

  function BrushControls(props: BrushControlsProps) {
    controlsSeen = props;
    React.useEffect(() => () => void (controlsSeen = null), []);
    return React.createElement("div", { "data-testid": "brush-controls" }, props.extras);
  }

  function BrushMaskTint(props: { dabs: readonly BrushDab[] }) {
    tintSeen = props.dabs;
    React.useEffect(() => () => void (tintSeen = null), []);
    return React.createElement("canvas", { "data-testid": "mask-tint" });
  }

  const develop = create<FakeDevelop>()((set) => ({
    photoId: "photo-1",
    paramBag: { ...initial },
    setDynParam: (key, value) => set((s) => ({ paramBag: { ...s.paramBag, [key]: value } })),
    setDynParams: (patch) => set((s) => ({ paramBag: { ...s.paramBag, ...patch } })),
    commitEdit: async (label, options) => {
      commits.push(label);
      commitDetails.push(options?.detail);
    },
  }));
  const uiStore = create<{ activeModule: string }>()(() => ({ activeModule: "develop" }));
  const canvas = create<{ held: CanvasTool | null; owner: string | null }>()(() => ({ held: null, owner: null }));

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id }, `${props.label} ${props.value}`);
  }

  const geometry: DevelopOverlayState = {
    rect: { x: 0, y: 0, w: IMAGE.w, h: IMAGE.h },
    imageRect: { x: 0, y: 0, w: IMAGE.w, h: IMAGE.h },
    nonce: 0,
    toScreen: (u, v) => ({ x: u * IMAGE.w, y: v * IMAGE.h }),
    toImage: (x, y) => ({ x: x / IMAGE.w, y: y / IMAGE.h }),
    radiusToScreen: (r) => r * IMAGE.h,
    radiusToImage: (px) => px / IMAGE.h,
    region: { x: 0, y: 0, width: 1, height: 1 },
    imageAspect: IMAGE.w / IMAGE.h,
    zoomScale: 1,
  };

  const members: FakeMembers = {
    version: 1,
    extensionId: EXT_ID,
    react: React,
    registerPanel: (c) => void panels.push(c),
    registerProcessingStage: (c) => void stages.push(c),
    unregisterProcessingStage: (id) => void unregistered.push(id),
    registerKeybinding: (c) => void keybindings.push(c),
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    components: { Slider },
    develop: {
      setCanvasTool: (tool) => canvas.setState(tool ? { held: tool, owner: EXT_ID } : { held: null, owner: null }),
      useCanvasToolHeld: () => canvas((s) => s.owner === EXT_ID && s.held !== null),
      setCanvasCursor: (cursor) => {
        const name = typeof cursor === "string" ? cursor : String(cursor);
        cursors.push(name);
        return () => {
          const i = cursors.lastIndexOf(name);
          if (i >= 0) cursors.splice(i, 1);
        };
      },
      useDevelopOverlay: () => geometry,
      brush: {
        defaults: BRUSH_DEFAULTS,
        actions: Object.keys(BRUSH_STEPS),
        step: stepBrush,
        shouldStamp: (...args) => {
          strokeHelperCalls.shouldStamp++;
          return shouldStamp(...args);
        },
        tipSpacing: () => undefined,
        tipDabs: (dab) => [dab],
        lineDabs: (...args) => {
          strokeHelperCalls.lineDabs++;
          return lineDabs(...args);
        },
      },
      BrushCursor,
      BrushControls,
      BrushMaskTint,
      framePoint: (el, clientX, clientY) => {
        const r = el.getBoundingClientRect();
        return { x: clientX - r.left, y: clientY - r.top };
      },
    },
    ui: ui as unknown as FakeMembers["ui"],
    navigation: { current: () => uiStore.getState().activeModule },
    stores: {
      create,
      useDevelopStore: develop as unknown as SafelightAPI["stores"]["useDevelopStore"],
    },
    keybindings: {
      getBinding: (id) => keybindings.find((k) => k.id === id)?.defaultCombo ?? "",
    },
  };

  return {
    api: strict(members, "api") as unknown as SafelightAPI,
    panels,
    stages,
    keybindings,
    params: () => develop.getState().paramBag,
    commits,
    commitDetails,
    unregistered,
    cursors,
    strokeHelperCalls,
    brushControls: () => controlsSeen,
    maskTint: () => tintSeen,
    brushCursor: () => cursorSeen,
    tool: () => {
      const s = canvas.getState();
      return s.owner === EXT_ID ? s.held : null;
    },
    takeCanvas: () => canvas.setState({ held: { overlay: () => null }, owner: "another" }),
    develop: { setState: (patch) => develop.setState(patch) },
    ui: { setState: (patch) => uiStore.setState(patch) },
    asked,
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
  };
}

const e = React.createElement;

const ui = {
  Button: ({ active, size: _size, variant: _variant, full: _full, ...rest }: ButtonProps) =>
    e("button", { ...rest, "data-active": active ? "true" : "false" }),
  Row: (props: RowProps) => e("div", null, props.children),
  Stack: (props: StackProps) => e("div", { style: props.style }, props.children),
  Toggle: (props: ToggleProps) =>
    e(
      "label",
      null,
      props.label,
      e("input", { type: "checkbox", checked: props.checked, onChange: (ev: React.ChangeEvent<HTMLInputElement>) => props.onChange(ev.target.checked) }),
    ),
};

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
