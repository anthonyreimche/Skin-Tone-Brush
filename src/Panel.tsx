// Skin Tone Brush — a Safelight extension.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 or later;
// see LICENSE.

// The Develop panel: the four separation sliders, the brush row (Paint or
// Done, Clear), and while the brush is on, core's brush controls with Show
// mask beside Erase. Sliders write the photo's edit as they move and commit on
// release.

import { brushPatch, officialBrush } from "./brush";
import { PAINT_ACTION_ID, SLIDERS, readSettings, type SliderSpec } from "./params";
import { clearMask, commitSlider, hasPaint, readMask, setSlider } from "./persistence";
import { React, api } from "./rt";
import { store } from "./store";

export function SkinPanel() {
  const { Slider } = api.components;
  const { BrushControls } = api.develop;
  const { Button, Toggle, Row, Stack } = api.ui;
  const dev = api.stores.useDevelopStore;
  const paramBag = dev((s) => s.paramBag);
  const armed = store()((s) => s.armed);
  const showMask = store()((s) => s.showMask);
  const brush = store()((s) => s);
  const held = api.develop.useCanvasToolHeld();
  const t = api.i18n.useT();

  // Another tool took the canvas (crop, masks, heal): the brush goes off.
  React.useEffect(() => {
    if (armed && !held) store().getState().setArmed(false);
  }, [armed, held]);

  const settings = readSettings(paramBag);
  const painted = hasPaint(readMask(paramBag));
  const combo = api.keybindings.getBinding(PAINT_ACTION_ID);
  const paintTitle = painted
    ? combo
      ? t("Paint over skin ({combo})", { combo })
      : t("Paint over skin")
    : combo
      ? t("Paint over skin ({combo}): the sliders act only where you paint", { combo })
      : t("Paint over skin: the sliders act only where you paint");

  const separationSlider = (s: SliderSpec) => (
    <Slider
      key={s.key}
      label={t(s.label)}
      value={Math.round(settings[s.key])}
      min={s.min}
      max={s.max}
      step={1}
      defaultValue={s.default}
      onChange={(v: number) => setSlider(s.key, v)}
      onCommit={() => void commitSlider(s.key)}
    />
  );

  return (
    <Stack gap={6} style={{ padding: 12 }}>
      <Stack gap={2}>{SLIDERS.map(separationSlider)}</Stack>
      <Row gap={6} style={{ marginTop: "4px" }}>
        <Button
          size="sm"
          active={armed}
          title={paintTitle}
          onClick={() => store().getState().toggleArmed()}
        >
          {armed ? t("Done") : t("Paint")}
        </Button>
        <Button size="sm" variant="ghost" disabled={!painted} onClick={() => void clearMask()}>
          {t("Clear")}
        </Button>
      </Row>
      {armed ? (
        <BrushControls
          settings={officialBrush(brush)}
          onChange={(next) => store().getState().setBrush(brushPatch(next))}
          onPreview={(on) => store().getState().setBrushPreview(on)}
          erase={brush.brushErase}
          onEraseChange={(brushErase) => store().getState().setBrush({ brushErase })}
          extras={<Toggle checked={showMask} onChange={(v: boolean) => store().getState().setShowMask(v)} label={t("Show mask")} />}
        />
      ) : null}
    </Stack>
  );
}
