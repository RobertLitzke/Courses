// The painter of mushroom-pan.ts: the pan, its juice and every slice as
// lit triangles, WebGL 2 with no library, on a canvas of its own that the
// stage copies in. Null where there is no WebGL 2; the figure then draws flat.

import { CELL, N, REACH, under, type Pan } from './pan-heat';
import { handleMesh, panMesh, sheetMesh, sliceMesh, type Mesh } from './pan-mesh';
import { MOST, R, sizeOf, THICK, type Piece } from './pan-pieces';
import * as G from './pan-shaders';

const FLOATS = 28;
const SHADOW = 1024;

/** A slice's turn and place, row by row: tipped, spun about the upright, and turned over on the way. */
export function pose(p: Piece, out: Float32Array, o: number): void {
  const flight = p.air > 0 ? 1 - Math.min(1, p.air / p.long) : 1;
  const turning = p.over ? Math.PI * (flight < 0.5 ? flight : flight - 1) : 0;
  const roll = (p.down === 0 ? Math.PI : 0) + turning;
  const high = p.air > 0 ? (p.over ? p.hop * 4 * flight * (1 - flight) + (p.z * flight) : p.z + 9 * (1 - flight * flight)) : p.z;
  const [cr, sr, cs, ss] = [Math.cos(roll), Math.sin(roll), Math.cos(p.spin), Math.sin(p.spin)];
  // Spun and rolled, then tipped about the level axis across the direction it is lifted from.
  const a = Math.hypot(p.tip[0], p.tip[1]);
  const [ux, uy] = a > 1e-4 ? [p.tip[0] / a, p.tip[1] / a] : [1, 0];
  const [ct, st] = [Math.cos(a), Math.sin(a)];
  const cols = [[cs, ss, 0], [-ss * cr, cs * cr, sr], [ss * sr, -cs * sr, cr]].map(([x, y, z]) => {
    const along = x * ux + y * uy;
    const next = along * ct - z * st;
    return [x + (next - along) * ux, y + (next - along) * uy, along * st + z * ct];
  });
  const at = [p.x, p.y, high + THICK / 2 + 0.02];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) out[o + r * 4 + c] = cols[c][r];
    out[o + r * 4 + 3] = at[r];
  }
}

export interface PanPainter {
  draw: (w: number, h: number, pan: Pan, list: readonly Piece[], o: { time: number; heat: number; glow: number }) => HTMLCanvasElement;
  close: () => void;
}

export function panPainter(): PanPainter | null {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const gl = (canvas?.getContext?.('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true }) ?? null) as WebGL2RenderingContext | null;
  if (!canvas || !gl) return null;

  const program = (vertex: string, fragment: string): WebGLProgram | null => {
    const p = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
    console.warn('pan:', ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p));
    return null;
  };
  const made = [[G.castPan, G.nothing], [G.castSlice, G.nothing], [G.panVertex, G.panFragment], [G.waterVertex, G.waterFragment], [G.sliceVertex, G.sliceFragment]].map(([v, f]) => program(v, f));
  if (made.some((p) => !p)) return null;
  const [castPan, castSlice, metal, juice, flesh] = made as WebGLProgram[];
  const each = gl.createBuffer();
  const values = new Float32Array(MOST * FLOATS);

  const load = (m: Mesh, parts: readonly number[], many = false) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW);
    let off = 0;
    parts.forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, m.stride * 4, off * 4);
      off += n;
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
    if (many) {
      gl.bindBuffer(gl.ARRAY_BUFFER, each);
      gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW);
      for (let i = 0; i < FLOATS / 4; i++) {
        gl.enableVertexAttribArray(2 + i);
        gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, FLOATS * 4, i * 16);
        gl.vertexAttribDivisor(2 + i, 1);
      }
    }
    return { vao, n: m.index.length };
  };
  const [pan3, handle3, sheet3, slice3] = [load(panMesh(), [3, 4]), load(handleMesh(), [3, 4]), load(sheetMesh(), [2]), load(sliceMesh(), [3, 4], true)];
  const show = (m: { vao: WebGLVertexArrayObject | null; n: number }, count = 0) => {
    gl.bindVertexArray(m.vao);
    if (count) gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, count);
    else gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  };

  const texture = (unit: number, filter: number) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  texture(0, gl.LINEAR);
  const map = texture(1, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const cast = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, cast);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.drawBuffers([gl.NONE]);

  const field = new Float32Array(N * N * 4);
  const lend = new Uint16Array(N * N);
  const spots = new Map<string, WebGLUniformLocation | null>();
  const use = (p: WebGLProgram, set: Record<string, number>) => {
    gl.useProgram(p);
    const id = made.indexOf(p);
    for (const [name, v] of Object.entries(set)) {
      const key = `${id}${name}`;
      if (!spots.has(key)) spots.set(key, gl.getUniformLocation(p, name));
      const at = spots.get(key)!;
      if (name === 'field' || name === 'shadow') gl.uniform1i(at, v);
      else gl.uniform1f(at, v);
    }
  };
  /** Squares off the pan borrow from the nearest on it, so nothing bleeds in at the rim. */
  for (let i = 0; i < N * N; i++) {
    const [x, y] = [((i % N) + 0.5 - N / 2) * CELL, (Math.floor(i / N) + 0.5 - N / 2) * CELL];
    const k = Math.min(1, (REACH - 0.6) / (Math.hypot(x, y) || 1));
    lend[i] = Math.floor((y * k) / CELL + N / 2) * N + Math.floor((x * k) / CELL + N / 2);
  }

  return {
    draw(w, h, pan, list, o) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      for (let i = 0; i < N * N; i++) {
        const j = lend[i];
        field[4 * i] = pan.temp[j];
        field[4 * i + 1] = pan.water[i];
        field[4 * i + 2] = 0;
        field[4 * i + 3] = pan.boil[i];
      }
      const count = Math.min(MOST, list.length);
      for (let i = 0; i < count; i++) {
        const p = list[i];
        const k = i * FLOATS;
        pose(p, values, k);
        const [a, b] = p.faces;
        const low = p.faces[p.down];
        values.set([p.seed, sizeOf(p) * (0.93 + 0.14 * ((p.seed * 13) % 1)), p.juice / 3.75, 0, a.brown, b.brown, a.dry, b.dry,
          a.lean[0], a.lean[1], b.lean[0], b.lean[1], p.core, a.temp, b.temp, Math.max(0, 1 - low.dry * 5000) * 0.4], k + 12);
        if (p.air <= 0 && p.z < THICK * 1.5) under(p.x, p.y, R, (q) => { field[4 * q + 2] = Math.min(1, field[4 * q + 2] + 0.8 * (1 - p.z / (THICK * 1.5))); });
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, field);
      gl.bindBuffer(gl.ARRAY_BUFFER, each);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, values, 0, count * FLOATS);

      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cast);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use(castPan, {});
      show(pan3);
      if (count) { use(castSlice, {}); show(slice3, count); }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const all = { field: 0, shadow: 1, time: o.time, heat: o.heat, glow: o.glow };
      use(metal, all);
      show(handle3);
      show(pan3);
      if (count) { use(flesh, all); show(slice3, count); }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      use(juice, all);
      show(sheet3);
      return canvas;
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
