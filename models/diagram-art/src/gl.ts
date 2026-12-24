// The least WebGL a showpiece needs: a picture worked out for every pixel by a
// fragment shader, on a canvas of its own that a `stage` copies in under its
// words. No library. Null where the page has no WebGL 2, and the figure then
// draws its plainer version. (land.ts draws meshes and stands on its own.)

export type Uniform = number | readonly number[];

export interface Shade {
  /** Draw `w` by `h` device pixels with these values set; the canvas to copy from. Unnamed values keep what they had. */
  draw: (w: number, h: number, values?: Readonly<Record<string, Uniform>>) => HTMLCanvasElement;
  /** Give the shader a picture under `name` (a sampler2D): a canvas or image, or floats four to a texel. */
  picture: (name: string, source: TexImageSource | { w: number; h: number; data: Float32Array }, o?: { repeat?: boolean; smooth?: boolean }) => void;
  close: () => void;
}

/**
 * A full-canvas fragment shader. `body` is GLSL ES 3.00 after the header: it
 * declares its own uniforms and writes `color` from `at` (0 to 1, y up) and
 * `size` (pixels).
 */
export function shade(body: string): Shade | null {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const gl = (canvas?.getContext?.('webgl2', { alpha: true, premultipliedAlpha: true }) ?? null) as WebGL2RenderingContext | null;
  if (!canvas || !gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, '#version 300 es\nout vec2 at; void main() { at = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.); gl_Position = vec4(at * 2. - 1., 0., 1.); }'],
    [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; precision highp int; in vec2 at; out vec4 color; uniform vec2 size;\n${body}`],
  ] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('shade:', ...(gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const where = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => {
    if (!where.has(name)) where.set(name, gl.getUniformLocation(program, name));
    return where.get(name)!;
  };
  const units = new Map<string, { unit: number; texture: WebGLTexture }>();
  return {
    draw(w, h, values = {}) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(place('size'), w, h);
      for (const [name, v] of Object.entries(values)) {
        const p = place(name);
        if (typeof v === 'number') gl.uniform1f(p, v);
        else if (v.length === 2) gl.uniform2f(p, v[0], v[1]);
        else if (v.length === 3) gl.uniform3f(p, v[0], v[1], v[2]);
        else if (v.length === 4) gl.uniform4f(p, v[0], v[1], v[2], v[3]);
        else if (v.length === 9) gl.uniformMatrix3fv(p, false, v as number[]);
        else if (v.length === 16) gl.uniformMatrix4fv(p, false, v as number[]);
        else gl.uniform1fv(p, v as number[]);
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
    picture(name, source, o = {}) {
      let slot = units.get(name);
      if (!slot) units.set(name, (slot = { unit: units.size, texture: gl.createTexture()! }));
      gl.activeTexture(gl.TEXTURE0 + slot.unit);
      gl.bindTexture(gl.TEXTURE_2D, slot.texture);
      const [wrap, filter] = [o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE, o.smooth === false ? gl.NEAREST : gl.LINEAR];
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
      if ('data' in source && source.data instanceof Float32Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, (source as { w: number }).w, (source as { h: number }).h, 0, gl.RGBA, gl.FLOAT, source.data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source as TexImageSource);
      gl.uniform1i(place(name), slot.unit);
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
