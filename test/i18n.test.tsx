// Skin Tone Brush in the interface's language (Safelight 3.2.11, #326). Its
// text is keyed by the English: the panel reads it through api.i18n, and what
// it registers (the panel's title, the shortcut's name) Safelight translates
// under the same keys. Every locale file translates every key the extension
// shows. Core's brush controls translate their own labels.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { activate, deactivate } from "../src/index";
import { SkinPanel } from "../src/Panel";
import { PARAM } from "../src/params";
import { fakeApi } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const painted = { [PARAM.mask]: [{ x: 0.5, y: 0.5, radius: 0.1, erase: false, feather: 0.5, opacity: 1, flow: 1, strokeStart: true }], [PARAM.maskOn]: 1 };

afterEach(() => {
  cleanup();
  deactivate();
});

/** Every key Skin Tone Brush shows: what it registers, and what its panel asks
 *  for painted or not, with or without a shortcut, and with the brush on. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  for (const bag of [{}, painted]) {
    for (const bound of [true, false]) {
      const rig = fakeApi(bag);
      activate(rig.api);
      for (const p of rig.panels) keys.add(p.title);
      for (const k of rig.keybindings) keys.add(k.label);
      if (!bound) rig.keybindings.length = 0;
      render(<SkinPanel />);
      fireEvent.click(screen.getByText("Paint"));
      for (const k of rig.asked) keys.add(k);
      cleanup();
      deactivate();
    }
  }
  return keys;
}

describe("Skin Tone Brush in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels its sliders, buttons and tooltip in the language in use", () => {
    const fr = locale("fr");
    const rig = fakeApi({}, { language: "fr", messages: fr });
    activate(rig.api);
    const { container } = render(<SkinPanel />);
    const labels = rig.sliders(container).map((s) => s.label);
    expect(labels).toEqual([fr.Smoothing, fr["Smoothing size"], fr.Texture, fr["Texture size"]]);
    const paint = screen.getByText(fr.Paint);
    expect(paint.getAttribute("title")).toBe("Peindre sur la peau (Shift+K) : les curseurs n'agissent que là où vous peignez");
    fireEvent.click(paint);
    expect(screen.getByText(fr.Done)).toBeTruthy();
    expect(screen.getByText(fr["Show mask"])).toBeTruthy();
  });

  it("keeps Undo's step names in English", () => {
    const de = locale("de");
    const rig = fakeApi({}, { language: "de", messages: de });
    activate(rig.api);
    const { container } = render(<SkinPanel />);
    const smoothing = rig.sliders(container)[0];
    expect(smoothing.label).toBe(de.Smoothing);
    smoothing.onCommit?.();
    expect(rig.commits).toEqual(["Skin Smoothing"]);
  });
});
