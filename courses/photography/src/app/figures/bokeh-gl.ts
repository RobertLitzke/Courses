// The lens of the bokeh figure: sharp pictures standing at their distances,
// each spread over the disc its distance gives (core/bokeh.ts), farthest
// first, in linear light. Points of light are drawn apart from the pictures,
// each as the exact image of the lens's opening, because a disc sampled from a
// picture of one bright speck is a spray of dots. WebGL 2 with float
// targets; without it, `bokehPainter` below lays the same things down in 2D.

import { BLADES, edgeAt } from '../../core/bokeh';

/** A picture for one distance: the canvas, and the part of the world it shows, metres right of and below the lens's axis. */
export interface Card { canvas: HTMLCanvasElement; box: readonly [number, number, number, number] }

/** A point of light: its place in metres, its color, linear, already times its brightness. */
export interface Spark { x: number; y: number; size: number; color: readonly [number, number, number] }

/** What to draw at one distance. */
export interface Sheet {
  card: Card | null;
  sparks: readonly Spark[];
  /** Frame widths to a metre there, and the blur's width in frame widths. */
  scale: number;
  blur: number;
  /** Frame-width discs and brightness for a spark `size` metres wide. */
  light: (size: number) => { wide: number; bright: number };
  /** How much brighter than its paint a picture is: sky is brighter than paint can say. */
  gain?: number;
}

export interface Opening { round: number; turn: number }

const HEAD = '#version 300 es\nprecision highp float;\n';
const EDGE = `uniform vec2 iris; // round, turn
float edge(float a) {
  float st = 6.2831853 / ${BLADES.toFixed(1)};
  float off = mod(a - iris.y, st) - st * 0.5;
  float s = cos(st * 0.5) / cos(off);
  return s + (1. - s) * max(0.22, iris.x);
}
`;
const QUAD = `${HEAD}uniform vec4 rect; uniform vec4 uvs; out vec2 uv;
void main() { vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = mix(uvs.xy, uvs.zw, k); gl_Position = vec4(mix(rect.xy, rect.zw, k), 0., 1.); }`;
const LOAD = `${HEAD}in vec2 uv; uniform sampler2D tex; out vec4 color;
void main() { vec4 s = texture(tex, uv); vec3 c = s.a > 0. ? s.rgb / s.a : vec3(0.); color = vec4(pow(c, vec3(2.2)) * s.a, s.a); }`;
const GATHER = `${HEAD}${EDGE}in vec2 uv; uniform sampler2D tex; uniform vec2 radius; uniform float lod; uniform int taps; uniform float gain; out vec4 color;
void main() {
  if (taps < 2) { color = textureLod(tex, uv, lod); color.rgb *= gain; return; }
  vec4 sum = vec4(0.); float w = 0.;
  for (int i = 0; i < taps; i++) {
    float a = float(i) * 2.39996323;
    float e = edge(a);
    vec2 p = uv + radius * sqrt((float(i) + .5) / float(taps)) * e * vec2(cos(a), sin(a));
    sum += textureLod(tex, p, lod) * e * e; w += e * e;
  }
  color = sum / w; color.rgb *= gain;
}`;
const SPARK_V = `${HEAD}in vec4 at; in vec3 tint; uniform vec2 frame; uniform float pad; out vec2 k; out vec3 c; out float px;
void main() {
  k = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  px = at.z * frame.x * .5; c = tint; k *= 1. + pad / px;
  gl_Position = vec4((at.xy + k * at.z * .5) * vec2(2., -2. * frame.x / frame.y), 0., 1.);
}`;
const SPARK_F = `${HEAD}${EDGE}in vec2 k; in vec3 c; in float px; out vec4 color;
void main() { float r = length(k); float e = px < 1.5 ? 1. : edge(atan(k.y, k.x)); color = vec4(c * clamp((e - r) * px + .5, 0., 1.), 0.); }`;
const SHOW = `${HEAD}in vec2 uv; uniform sampler2D tex; out vec4 color;
void main() {
  vec3 c = texture(tex, uv).rgb;
  vec2 v = uv - .5; c *= 1. - .55 * dot(v, v);
  c = mix(c, .62 + .38 * (1. - exp(-(c - .62) / .38)), step(.62, c));
  color = vec4(pow(c, vec3(1. / 2.2)), 1.);
}`;

export interface LensPainter {
  /** The scene through the lens, `w` by `h` device pixels. `quick` takes fewer samples, for while it moves. */
  draw: (w: number, h: number, sheets: readonly Sheet[], o: Opening, quick: boolean) => HTMLCanvasElement;
  close: () => void;
}

export function lensPainter(): LensPainter | null {
  const canvas = document.createElement('canvas');
  const gl = (canvas.getContext?.('webgl2', { alpha: false, antialias: false }) ?? null) as WebGL2RenderingContext | null;
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const build = (vert: string, frag: string) => {
    const p = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('bokeh:', ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p));
      return null;
    }
    const at = new Map<string, WebGLUniformLocation | null>();
    return { p, u: (name: string) => { if (!at.has(name)) at.set(name, gl.getUniformLocation(p, name)); return at.get(name)!; } };
  };
  const [load, gather, spark, show] = [build(QUAD, LOAD), build(QUAD, GATHER), build(SPARK_V, SPARK_F), build(QUAD, SHOW)];
  if (!load || !gather || !spark || !show) return null;

  const plain = gl.createVertexArray();
  const many = gl.createVertexArray();
  const list = gl.createBuffer();
  gl.bindVertexArray(many);
  gl.bindBuffer(gl.ARRAY_BUFFER, list);
  for (const [name, n, from] of [['at', 4, 0], ['tint', 3, 16]] as const) {
    const loc = gl.getAttribLocation(spark.p, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 28, from);
    gl.vertexAttribDivisor(loc, 1);
  }
  const texture = (min: number) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const quad = (p: NonNullable<typeof load>, rect: readonly number[], uvs: readonly number[]) => {
    gl.uniform4f(p.u('rect'), rect[0], rect[1], rect[2], rect[3]);
    gl.uniform4f(p.u('uvs'), uvs[0], uvs[1], uvs[2], uvs[3]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  /** A picture in linear light, times its cover, with its smaller copies: what the gathering reads. */
  const kept = new WeakMap<HTMLCanvasElement, WebGLTexture>();
  const target = gl.createFramebuffer();
  const linear = (source: HTMLCanvasElement) => {
    const had = kept.get(source);
    if (had) return had;
    const [w, h] = [source.width, source.height];
    const raw = texture(gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    const out = texture(gl.LINEAR_MIPMAP_LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.SRGB8_ALPHA8, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(load.p);
    gl.bindVertexArray(plain);
    gl.bindTexture(gl.TEXTURE_2D, raw);
    quad(load, [-1, -1, 1, 1], [0, 0, 1, 1]);
    gl.deleteTexture(raw);
    gl.bindTexture(gl.TEXTURE_2D, out);
    gl.generateMipmap(gl.TEXTURE_2D);
    kept.set(source, out);
    return out;
  };

  let light: { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number } | null = null;
  return {
    draw(w, h, sheets, o, quick) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const cards = sheets.map((s) => s.card && linear(s.card.canvas));
      if (!light || light.w !== w || light.h !== h) {
        if (light) { gl.deleteTexture(light.tex); gl.deleteFramebuffer(light.fb); }
        const tex = texture(gl.LINEAR);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
        light = { tex, fb: gl.createFramebuffer()!, w, h };
        gl.bindFramebuffer(gl.FRAMEBUFFER, light.fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, light.fb);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      const tall = h / w;
      sheets.forEach((s, i) => {
        if (s.card) {
          const [x0, y0, x1, y1] = s.card.box;
          const [bw, bh] = [(x1 - x0) * s.scale, (y1 - y0) * s.scale];
          const R = (s.blur * w) / 2;
          const most = quick ? 36 : 110;
          const taps = R < 0.55 ? 1 : Math.max(8, Math.min(most, Math.round(R * R * 1.6)));
          const gap = taps < 2 ? 1 : Math.max(1, R * Math.sqrt(Math.PI / taps) * 1.15);
          gl.useProgram(gather.p);
          gl.bindVertexArray(plain);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.bindTexture(gl.TEXTURE_2D, cards[i]);
          gl.uniform2f(gather.u('radius'), s.blur / 2 / bw, s.blur / 2 / bh);
          gl.uniform1f(gather.u('lod'), Math.max(0, Math.log2((s.card.canvas.width / (bw * w)) * gap)));
          gl.uniform1i(gather.u('taps'), taps);
          gl.uniform1f(gather.u('gain'), s.gain ?? 1);
          gl.uniform2f(gather.u('iris'), o.round, o.turn);
          // The whole frame, and where its corners fall on the picture; past the picture's edge its border carries on.
          const u = (x: number) => (x / s.scale - x0) / (x1 - x0);
          const v = (y: number) => (y / s.scale - y0) / (y1 - y0);
          quad(gather, [-1, 1, 1, -1], [u(-0.5), v(-tall / 2), u(0.5), v(tall / 2)]);
        }
        const data: number[] = [];
        for (const p of s.sparks) {
          const l = s.light(p.size);
          const wide = Math.max(l.wide, 1.5 / w);
          const [x, y] = [p.x * s.scale, p.y * s.scale];
          if (Math.abs(x) > 0.5 + wide || Math.abs(y) > tall / 2 + wide) continue;
          const lit = l.bright * (l.wide / wide) ** 2;
          const b = Math.min(lit, 1.5 / Math.max(...p.color)); // past this a sensor is full, and would lose the light's color
          data.push(x, y, wide, 0, p.color[0] * b, p.color[1] * b, p.color[2] * b);
        }
        if (!data.length) return;
        gl.useProgram(spark.p);
        gl.bindVertexArray(many);
        gl.bindBuffer(gl.ARRAY_BUFFER, list);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.uniform2f(spark.u('frame'), w, h);
        gl.uniform1f(spark.u('pad'), 1);
        gl.uniform2f(spark.u('iris'), o.round, o.turn);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 7);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.BLEND);
      gl.useProgram(show.p);
      gl.bindVertexArray(plain);
      gl.bindTexture(gl.TEXTURE_2D, light.tex);
      quad(show, [-1, -1, 1, 1], [0, 0, 1, 1]);
      return canvas;
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

/** The same scene in plain 2D, `w` by `h` units: the browser's own blur for the pictures, and each light as its shape. */
export function paintFlat(c: CanvasRenderingContext2D, w: number, h: number, sheets: readonly Sheet[], o: Opening): void {
  c.save();
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  const k = c.getTransform().a;
  for (const s of sheets) {
    const m = s.scale * w;
    if (s.card) {
      const [x0, y0, x1, y1] = s.card.box;
      const soft = (s.blur * w * k) / 4;
      c.filter = soft > 0.4 ? `blur(${soft.toFixed(1)}px)` : 'none';
      c.drawImage(s.card.canvas, w / 2 + x0 * m, h / 2 + y0 * m, (x1 - x0) * m, (y1 - y0) * m);
      c.filter = 'none';
    }
    c.globalCompositeOperation = 'lighter';
    for (const p of s.sparks) {
      const { wide, bright } = s.light(p.size);
      const r = Math.max(0.8, (wide * w) / 2);
      const [x, y] = [w / 2 + p.x * m, h / 2 + p.y * m];
      if (x < -r || x > w + r || y < -r || y > h + r) continue;
      c.fillStyle = `rgb(${p.color.map((v) => Math.round(255 * Math.min(1, v * bright) ** (1 / 2.2))).join(',')})`;
      c.beginPath();
      for (let i = 0; i < 36; i++) { const a = (i / 36) * 2 * Math.PI; const e = r * edgeAt(a, o.round, o.turn); c.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e); }
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }
  c.restore();
}
