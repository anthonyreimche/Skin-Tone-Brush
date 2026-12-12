//#region src/brush.ts
function e(e, t) {
	return {
		radius: e.brushSize,
		erase: t || e.brushErase,
		feather: e.brushFeather,
		opacity: e.brushOpacity,
		flow: e.brushFlow
	};
}
function t(t, n, r, i) {
	return {
		x: t.x,
		y: t.y,
		...e(n, r),
		...i ? { strokeStart: !0 } : {}
	};
}
var n = {
	size: "brushSize",
	feather: "brushFeather",
	opacity: "brushOpacity",
	flow: "brushFlow"
};
function r(e) {
	return {
		size: e.brushSize,
		feather: e.brushFeather,
		opacity: e.brushOpacity,
		flow: e.brushFlow
	};
}
function i(e) {
	let t = {};
	for (let r of Object.keys(n)) {
		let i = e[r];
		i !== void 0 && (t[n[r]] = i);
	}
	return t;
}
//#endregion
//#region src/params.ts
var a = "skin-tone-brush", o = `${a}.smooth`, s = `${a}.panel`, c = `${a}.paint`, l = [
	{
		key: "smoothing",
		label: "Smoothing",
		min: 0,
		max: 100,
		default: 50,
		history: "Skin Smoothing"
	},
	{
		key: "smoothSize",
		label: "Smoothing size",
		min: 0,
		max: 100,
		default: 50,
		history: "Skin Smoothing Size"
	},
	{
		key: "textureAmount",
		label: "Texture",
		min: 0,
		max: 150,
		default: 100,
		history: "Skin Texture"
	},
	{
		key: "textureSize",
		label: "Texture size",
		min: 0,
		max: 100,
		default: 50,
		history: "Skin Texture Size"
	}
], u = {
	smoothing: 50,
	smoothSize: 50,
	textureAmount: 100,
	textureSize: 50
}, d = (e) => `${o}.${e}`, f = "mask", p = "maskOn", m = {
	mask: d(f),
	maskOn: d(p),
	smoothing: d("smoothing"),
	smoothSize: d("smoothSize"),
	textureAmount: d("textureAmount"),
	textureSize: d("textureSize")
}, h = (e) => typeof e == "number" && Number.isFinite(e);
function g(e) {
	let t = { ...u };
	for (let n of l) {
		let r = e[m[n.key]];
		h(r) && (t[n.key] = Math.min(n.max, Math.max(n.min, r)));
	}
	return t;
}
function _(e) {
	return Object.fromEntries(l.map((t) => [m[t.key], e[t.key]]));
}
//#endregion
//#region src/rt.ts
var v, y;
function b(e) {
	y = e, v = e.react;
}
//#endregion
//#region src/persistence.ts
var x = (e) => typeof e == "number" && Number.isFinite(e);
function S(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e;
	return x(t.x) && x(t.y) && x(t.radius) && x(t.feather) && x(t.opacity) && x(t.flow) && typeof t.erase == "boolean";
}
function C(e) {
	return Array.isArray(e) && e.every(S) ? e : [];
}
function w(e) {
	return C(e[m.mask]);
}
var T = (e) => e.some((e) => !e.erase);
function E(e) {
	return {
		[m.mask]: [...e],
		[m.maskOn]: +!!T(e)
	};
}
function D() {
	return y.stores.useDevelopStore.getState();
}
function O(e) {
	let t = D();
	t.setDynParams(E([...w(t.paramBag), ...e]));
}
function k() {
	return D().commitEdit("Skin Brush Stroke");
}
async function A() {
	let e = D();
	e.setDynParams(E([])), await e.commitEdit("Clear Skin Brush");
}
function j(e, t) {
	let n = l.find((t) => t.key === e), r = Math.round(t);
	D().setDynParam(m[e], n ? Math.min(n.max, Math.max(n.min, r)) : r);
}
function M(e) {
	let t = l.find((t) => t.key === e);
	return D().commitEdit(t?.history ?? "Skin Tone Brush");
}
async function N() {
	let e = D();
	e.setDynParams({
		..._(u),
		...E([])
	}), await e.commitEdit("Reset Skin Tone Brush", { detail: "Sliders reset · Strokes cleared" });
}
//#endregion
//#region src/store.ts
var P = null;
function ee() {
	return P = y.stores.create()((e) => ({
		brushSize: y.develop.brush.defaults.size,
		brushFeather: y.develop.brush.defaults.feather,
		brushOpacity: y.develop.brush.defaults.opacity,
		brushFlow: y.develop.brush.defaults.flow,
		brushErase: !1,
		armed: !1,
		showMask: !0,
		brushPreview: !1,
		setArmed: (t) => e({ armed: t }),
		toggleArmed: () => e((e) => ({ armed: !e.armed })),
		setShowMask: (t) => e({ showMask: t }),
		setBrush: (t) => e(t),
		setBrushPreview: (t) => e({ brushPreview: t })
	})), P;
}
function F() {
	if (!P) throw Error("[skin-tone-brush] store used before activate()");
	return P;
}
//#endregion
//#region src/Overlay.tsx
function I(e) {
	let { brushSize: t, brushFeather: n, brushOpacity: r, brushFlow: i, brushErase: a } = e;
	return {
		brushSize: t,
		brushFeather: n,
		brushOpacity: r,
		brushFlow: i,
		brushErase: a
	};
}
function te() {
	let n = y.stores.useDevelopStore, r = F()((e) => e.armed), i = F()((e) => e.showMask), a = F()((e) => e.brushSize), o = F()((e) => e.brushFeather), s = F()((e) => e.brushErase), c = F()((e) => e.brushPreview), l = n((e) => e.photoId), u = n((e) => e.paramBag[m.mask]), { rect: d, toImage: f, toScreen: p, radiusToScreen: h, imageAspect: g } = y.develop.useDevelopOverlay(), _ = v.useMemo(() => C(u), [u]), [b, x] = v.useState(!1), [S, w] = v.useState(null), T = v.useRef(null), E = v.useRef(null), D = r && !!d && !!l && !!f && !!p && !!h;
	v.useEffect(() => {
		if (D) return y.develop.setCanvasCursor("crosshair", { priority: 20 });
	}, [D]), v.useEffect(() => {
		T.current = null, E.current = null;
	}, [l]);
	let A = (n) => {
		if (!D || n.button !== 0 || !f) return;
		let r = y.develop.framePoint(n.currentTarget, n.clientX, n.clientY), i = f(r.x, r.y);
		n.preventDefault(), n.stopPropagation(), n.currentTarget.setPointerCapture(n.pointerId);
		let a = I(F().getState());
		O(n.shiftKey && E.current ? y.develop.brush.lineDabs(E.current, i, e(a, n.altKey), g) : [t(i, a, n.altKey, !0)]), E.current = i, T.current = { last: i }, w(r);
	}, j = (e) => {
		if (!D || !f) return;
		let n = y.develop.framePoint(e.currentTarget, e.clientX, e.clientY);
		w(n), x(e.altKey);
		let r = T.current;
		if (!r) return;
		let i = f(n.x, n.y), a = I(F().getState());
		y.develop.brush.shouldStamp(r.last, i, a.brushSize, g) && (O([t(i, a, e.altKey, !1)]), r.last = i, E.current = i);
	}, M = (e) => {
		T.current && (T.current = null, e.currentTarget.hasPointerCapture(e.pointerId) && e.currentTarget.releasePointerCapture(e.pointerId), k());
	};
	if (!D) return null;
	let N = b || s;
	return /* @__PURE__ */ v.createElement("div", {
		"data-testid": "skin-tone-brush-overlay",
		onPointerDown: A,
		onPointerMove: j,
		onPointerUp: M,
		onPointerCancel: M,
		onPointerLeave: () => {
			T.current || w(null);
		},
		style: {
			position: "absolute",
			inset: 0,
			touchAction: "none",
			overflow: "hidden"
		}
	}, i ? /* @__PURE__ */ v.createElement(y.develop.BrushMaskTint, { dabs: _ }) : null, /* @__PURE__ */ v.createElement(y.develop.BrushCursor, {
		at: c ? "centre" : S,
		size: a,
		feather: o,
		erase: N
	}));
}
function L(e, t) {
	let n = y.develop.brush.step(e, r(F().getState()));
	return n ? (t && F().getState().setBrush(i({ [n.key]: n.value })), !0) : !1;
}
var R = {
	overlay: te,
	zoomable: !0,
	onEscape: () => F().getState().setArmed(!1),
	onAction: (e) => L(e, !0),
	wants: (e) => L(e, !1)
};
//#endregion
//#region src/Panel.tsx
function z() {
	let { Slider: e } = y.components, { BrushControls: t } = y.develop, { Button: n, Toggle: a, Row: o, Stack: s } = y.ui, u = y.stores.useDevelopStore, d = u((e) => e.paramBag), f = F()((e) => e.armed), p = F()((e) => e.showMask), m = F()((e) => e), h = y.develop.useCanvasToolHeld(), _ = y.i18n.useT();
	v.useEffect(() => {
		f && !h && F().getState().setArmed(!1);
	}, [f, h]);
	let b = g(d), x = T(w(d)), S = y.keybindings.getBinding(c), C = x ? S ? _("Paint over skin ({combo})", { combo: S }) : _("Paint over skin") : S ? _("Paint over skin ({combo}): the sliders act only where you paint", { combo: S }) : _("Paint over skin: the sliders act only where you paint");
	return /* @__PURE__ */ v.createElement(s, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ v.createElement(s, { gap: 2 }, l.map((t) => /* @__PURE__ */ v.createElement(e, {
		key: t.key,
		label: _(t.label),
		value: Math.round(b[t.key]),
		min: t.min,
		max: t.max,
		step: 1,
		defaultValue: t.default,
		onChange: (e) => j(t.key, e),
		onCommit: () => void M(t.key)
	}))), /* @__PURE__ */ v.createElement(o, {
		gap: 6,
		style: { marginTop: "4px" }
	}, /* @__PURE__ */ v.createElement(n, {
		size: "sm",
		active: f,
		title: C,
		onClick: () => F().getState().toggleArmed()
	}, _(f ? "Done" : "Paint")), /* @__PURE__ */ v.createElement(n, {
		size: "sm",
		variant: "ghost",
		disabled: !x,
		onClick: () => void A()
	}, _("Clear"))), f ? /* @__PURE__ */ v.createElement(t, {
		settings: r(m),
		onChange: (e) => F().getState().setBrush(i(e)),
		onPreview: (e) => F().getState().setBrushPreview(e),
		erase: m.brushErase,
		onEraseChange: (e) => F().getState().setBrush({ brushErase: e }),
		extras: /* @__PURE__ */ v.createElement(a, {
			checked: p,
			onChange: (e) => F().getState().setShowMask(e),
			label: _("Show mask")
		})
	}) : null);
}
//#endregion
//#region src/model.ts
var B = 4096, ne = .5, re = 1e-4, V = {
	min: 1,
	ratio: 20
}, H = {
	min: 4,
	ratio: 16
}, U = .02, W = .1, G = (e) => Number.isInteger(e) ? `${e}.0` : String(e), K = (e) => Array.from({ length: 6 }, (e, t) => t + 1).map((t) => `stbTap(p, dir, ${e * t} * stride)`), q = Array.from({ length: 6 }, (e, t) => {
	let n = t + 1, [r, i] = [K(1)[t], K(-1)[t]];
	return `    w = exp(-${G(n * n)} / (2.0 * t2));\n    acc += w * (${r} + ${i});\n    wsum += 2.0 * w;`;
}).join("\n"), J = `
ivec2 stbSize() { return ivec2(floor(1.0 / uTexel + 0.5)); }
float stbAnchor() {
  vec2 res = 1.0 / uTexel;
  return max(res.x, res.y) / ${G(B)};
}
float stbSplitRef(float v) { return ${G(V.min)} * pow(${G(V.ratio)}, clamp(v, 0.0, 100.0) / 100.0); }
float stbSmoothRef(float v) { return ${G(H.min)} * pow(${G(H.ratio)}, clamp(v, 0.0, 100.0) / 100.0); }
float stbSplitVariance(float size) {
  float a = stbAnchor();
  float s = stbSplitRef(size);
  return s * s * a * a;
}
float stbWideVariance(float size, float wide) {
  float a = stbAnchor();
  float s = stbSplitRef(size);
  float e = stbSmoothRef(wide);
  return (s * s + e * e) * a * a;
}
int stbPlan(float v2, out float t2) {
  int n = 0;
  float p = 1.0;
  for (int i = 0; i < 9; i++) {
    float q = p * 4.0;
    if ((q - 1.0) / 3.0 + q * ${G(ne)} > v2) break;
    p = q;
    n++;
  }
  t2 = clamp((v2 - (p - 1.0) / 3.0) / p, ${G(re)}, ${G(3)});
  return n;
}
ivec4 stbChainRegion(float v2) {
  float t2;
  int n = stbPlan(v2, t2);
  return uPassIndex / 2 <= n ? ivec4(ivec2(0), stbSize()) : ivec4(0);
}
vec3 stbAt(ivec2 t) { return fetchPrev4(clamp(t, ivec2(0), stbSize() - 1)).rgb; }
vec3 stbTap(ivec2 p, ivec2 dir, int k) { return stbAt(p + dir * k); }
vec3 stbChainDraw(ivec2 p, vec3 own, float v2) {
  float t2;
  int n = stbPlan(v2, t2);
  int level = uPassIndex / 2;
  if (level > n) return own;
  ivec2 dir = uPassIndex - 2 * level == 0 ? ivec2(1, 0) : ivec2(0, 1);
  int stride = 1 << level;
  if (level < n) {
    return 0.375 * own + 0.25 * (${K(1)[0]} + ${K(-1)[0]}) + 0.0625 * (${K(1)[1]} + ${K(-1)[1]});
  }
  vec3 acc = own;
  float wsum = 1.0;
  float w;
${q}
  return acc / wsum;
}`, Y = "c.rgb = stbChainDraw(ivec2(gl_FragCoord.xy), c.rgb, stbWideVariance(textureSize, smoothSize));", ie = "return stbChainRegion(stbWideVariance(textureSize, smoothSize));", ae = "c.rgb = stbChainDraw(ivec2(gl_FragCoord.xy), c.rgb, stbSplitVariance(textureSize));", oe = "return stbChainRegion(stbSplitVariance(textureSize));", se = "\n{\n  ivec2 p = ivec2(gl_FragCoord.xy);\n  ivec2 nb = max(stbSize() / 2, ivec2(1));\n  ivec2 b = min(p / 2, nb - 1) * 2;\n  vec3 e = 0.25 * (stbAt(b) + stbAt(b + ivec2(1, 0)) + stbAt(b + ivec2(0, 1)) + stbAt(b + ivec2(1, 1)));\n  int ch = p.x % 2 + 2 * (p.y % 2);\n  c = vec4(fetchInput(p), ch == 0 ? e.r : (ch == 1 ? e.g : e.b));\n}", ce = `
float stbPacked(ivec2 blk, int ch) {
  return fetchPrev4(clamp(blk * 2 + ivec2(ch % 2, ch / 2), ivec2(0), stbSize() - 1)).a;
}
vec3 stbBlock(ivec2 blk) { return vec3(stbPacked(blk, 0), stbPacked(blk, 1), stbPacked(blk, 2)); }
vec3 stbEven(highp ivec2 p) {
  ivec2 nb = max(stbSize() / 2, ivec2(1));
  vec2 u = (vec2(p) - 0.5) * 0.5;
  vec2 i0 = floor(u);
  vec2 fr = u - i0;
  ivec2 a = clamp(ivec2(i0), ivec2(0), nb - 1);
  ivec2 b = clamp(ivec2(i0) + 1, ivec2(0), nb - 1);
  vec3 top = mix(stbBlock(a), stbBlock(ivec2(b.x, a.y)), fr.x);
  vec3 bottom = mix(stbBlock(ivec2(a.x, b.y)), stbBlock(b), fr.x);
  return mix(top, bottom, fr.y);
}
float stbProtection(vec3 d, vec3 low) {
  float ref = max((abs(low.r) + abs(low.g) + abs(low.b)) / 3.0, ${G(U)});
  float q = dot(d, d) / (3.0 * ref * ref * ${G(W * W)});
  return exp(-q * q);
}`, X = "\n{\n  ivec2 p = ivec2(gl_FragCoord.xy);\n  vec3 low = c.rgb;\n  vec3 d = stbEven(p) - low;\n  float s = clamp(smoothing, 0.0, 100.0) / 100.0;\n  float k = clamp(textureAmount, 0.0, 150.0) / 100.0;\n  c = vec4(s * stbProtection(d, low) * d + (k - 1.0) * (fetchInput(p) - low), 1.0);\n}", le = "\nif (maskOn > 0.5) {\n  float cov = mask(srcUv);\n  if (cov > 0.0) lin += cov * stageResult;\n}", Z = (e) => {
	let t = l.find((t) => t.key === e);
	if (!t) throw Error(`no slider ${e}`);
	return {
		key: e,
		glslType: "float",
		default: t.default,
		range: {
			min: t.min,
			max: t.max,
			step: 1
		},
		label: t.label
	};
}, ue = {
	key: p,
	glslType: "float",
	default: 0,
	label: "Painted",
	computed: !0
};
function de() {
	return {
		id: o,
		name: "Skin Tone Brush",
		phase: "decode",
		priority: 900,
		space: { encoding: "perceptual" },
		reads: "current",
		presetScope: "per-image",
		computeUniforms: ({ paramBag: e }) => ({ [p]: +!!T(w(e)) }),
		dormantWhen: { [p]: 0 },
		uniforms: [ue],
		textures: [{
			key: f,
			kind: "coverage"
		}],
		passes: [
			{
				glsl: Y,
				helpers: J,
				region: ie,
				iterations: 20,
				channels: 4,
				uniforms: [Z("textureSize"), Z("smoothSize")]
			},
			{
				glsl: se,
				helpers: J,
				channels: 4
			},
			{
				glsl: ae,
				helpers: J,
				region: oe,
				iterations: 20,
				channels: 4,
				keep: !0,
				uniforms: [Z("textureSize")]
			},
			{
				glsl: X,
				helpers: `${J}\n${ce}`,
				channels: 4,
				uniforms: [Z("smoothing"), Z("textureAmount")]
			}
		],
		glsl: le
	};
}
//#endregion
//#region src/index.tsx
var Q = null, $ = null;
function fe(e) {
	b(e), ee(), Q = e, e.registerProcessingStage(de()), $ = F().subscribe((t, n) => {
		t.armed !== n.armed && e.develop.setCanvasTool(t.armed ? R : null);
	}), e.registerKeybinding({
		id: c,
		label: "Paint skin smoothing",
		category: "Develop",
		defaultCombo: "Shift+K",
		handler: () => {
			e.navigation.current() === "develop" && e.stores.useDevelopStore.getState().photoId && F().getState().toggleArmed();
		}
	}), e.registerPanel({
		id: s,
		title: "Skin Tone Brush",
		component: z,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 250
		},
		modules: ["develop"],
		onReset: () => void N()
	});
}
function pe() {
	let e = Q;
	if (e) {
		Q = null;
		try {
			F().getState().setArmed(!1), $?.(), $ = null, e.develop.setCanvasTool(null), e.unregisterProcessingStage(o);
		} catch (e) {
			console.warn("[skin-tone-brush] deactivate failed:", e);
		}
	}
}
//#endregion
export { a as EXT_ID, s as PANEL_ID, fe as activate, pe as deactivate };

//# sourceMappingURL=index.js.map