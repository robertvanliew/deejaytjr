/**
 * The record on the homepage, drawn on the GPU.
 *
 * It is a portrait of the vinyl she actually plays: in all three winning
 * routines the records are clear, smoke-grey pressings with a black label and
 * her signature on it. Clear plastic with a fine spiral cut into it splits
 * white light, so the colour in the highlight is the grating equation rather
 * than a painted gradient, and it moves when the light does.
 *
 * One quad, one fragment shader, no library. Returns null without WebGL2 and
 * the CSS record underneath stays visible.
 */

const VERT = `#version 300 es
in vec2 a; out vec2 p;
void main(){ p = a; gl_Position = vec4(a, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform float uRot, uNeedle;
uniform vec2 uLight;
uniform sampler2D uLabel;

float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x){ float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
vec3 bump(vec3 x){ return max(vec3(0.), 1. - x * x); }

/* Light split by the grooves: sum the visible orders of d * u = n * lambda. */
vec3 grating(float u){
  vec3 c = vec3(0.);
  for (int n = 1; n <= 5; n++) {
    float y = (u * 1750. / float(n) - 380.) / 400.;
    c += bump(3.6 * (vec3(y) - vec3(.76, .5, .22)));
  }
  return c;
}

float streak(vec2 q, vec2 dir, vec3 light, float tight){
  vec3 V = normalize(vec3(-q, 2.4));
  vec3 L = normalize(light - vec3(q, 0.));
  vec3 H = normalize(L + V);
  float t = dot(vec3(-dir.y, dir.x, 0.), H);
  return pow(max(0., 1. - t * t), tight);
}

void main(){
  float r = length(p);
  float aa = fwidth(r);
  float disc = 1. - smoothstep(.972 - aa, .972, r);
  disc *= smoothstep(.017, .017 + aa, r);
  if (disc <= 0.) { o = vec4(0.); return; }

  vec2 dir = p / max(r, 1e-4);
  float ang = atan(p.y, p.x) + uRot;

  /* Pressing: quiet tone changes from ring to ring, and wider gaps. */
  float cut = smoothstep(.385, .395, r) * (1. - smoothstep(.935, .945, r));
  float tone = noise(r * 46.) * .6 + noise(r * 190.) * .4;
  float ring = sin(r * 900.) * .5 + .5;
  float gap = 0.;
  gap += 1. - smoothstep(.0, .004, abs(r - .53));
  gap += 1. - smoothstep(.0, .004, abs(r - .67));
  gap += 1. - smoothstep(.0, .004, abs(r - .815));

  /* A real pressing is never perfectly flat; this is what shimmers as it turns. */
  float warp = sin(ang * 2. + r * 5.) * .018 + sin(ang * 5. - r * 9.) * .007;
  vec2 wd = normalize(dir + vec2(-dir.y, dir.x) * warp * cut);

  vec3 key  = vec3(uLight * 1.5, 1.15);
  vec3 fill = vec3(1.3, -1.5, 1.4);
  float s1 = streak(p, wd, key, 70.);
  float s2 = streak(p, wd, fill, 120.);
  /* The lamp side of the disc is brighter than the side facing away. */
  s1 *= mix(.34, 1., smoothstep(-.5, .6, dot(dir, normalize(uLight + 1e-3))));

  vec3 L = normalize(key - vec3(p, 0.));
  vec3 V = normalize(vec3(-p, 2.4));
  float u = abs(dot((L + V).xy, wd));
  vec3 split = grating(u);

  /* Smoke-tinted clear plastic. */
  vec3 base = mix(vec3(.235, .24, .255), vec3(.36, .365, .38), tone * .55 + ring * .12);
  float alpha = mix(.80, .70, tone);
  base = mix(base, vec3(.50, .505, .52), gap * cut * .5);

  /* Already played: the grooves outside the needle warm to her sand. */
  float played = smoothstep(uNeedle - aa, uNeedle + aa, r) * cut;
  base = mix(base, base * vec3(1.24, 1.14, .94) + vec3(.06, .045, .015), played * .75);

  vec3 col = base;
  vec3 hot = vec3(1.) * (s1 * .55 + s2 * .16);
  vec3 iris = split * (s1 * .55 + s2 * .10);
  col += (hot * (.62 + .38 * ring) * mix(.7, 1., tone) + iris) * mix(.35, 1., cut);
  alpha = clamp(alpha + s1 * .3, 0., 1.);

  /* Polished lip and run-out catch the light as a thin edge. */
  float lip = smoothstep(.945, .955, r);
  col += lip * (.10 + .55 * pow(max(0., dot(dir, normalize(uLight + 1e-3))), 3.));
  float edge = smoothstep(.962, .970, r);
  col = mix(col, vec3(.86), edge * .5);

  /* Needle position. */
  float needle = 1. - smoothstep(.0018, .0018 + aa * 1.5, abs(r - uNeedle));
  col = mix(col, vec3(1., .97, .90), needle * .95);
  alpha = max(alpha, needle);

  /* Label, turning with the record. */
  float lab = 1. - smoothstep(.335 - aa, .335, r);
  if (lab > 0.) {
    float c = cos(uRot), s = sin(uRot);
    vec2 q = mat2(c, s, -s, c) * p / .335;
    vec3 art = texture(uLabel, q * vec2(.5, -.5) + .5).rgb;
    art += s1 * .10;
    col = mix(col, art, lab);
    alpha = mix(alpha, 1., lab);
  }

  alpha *= disc;
  o = vec4(clamp(col, 0., 1.) * alpha, alpha);
}`;

export interface Vinyl {
  draw(rot: number, needle: number, light: [number, number]): void;
  label(year: string): void;
  resize(): void;
}

export function createVinyl(canvas: HTMLCanvasElement, signature: string, onReady: () => void): Vinyl | null {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const v = compile(gl.VERTEX_SHADER, VERT);
  const f = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!v || !f) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, v);
  gl.attachShader(prog, f);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

  const loc = (n: string) => gl.getUniformLocation(prog, n);
  const uRot = loc('uRot');
  const uNeedle = loc('uNeedle');
  const uLight = loc('uLight');

  /* The label is drawn in 2D once per year and uploaded as a texture. */
  const art = document.createElement('canvas');
  art.width = art.height = 1024;
  const g = art.getContext('2d')!;
  const sig = new Image();
  const tex = gl.createTexture();
  let year = '';

  const paint = () => {
    g.fillStyle = '#0e0d0c';
    g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = 'rgba(213,201,177,.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(512, 512, 470, 0, Math.PI * 2);
    g.stroke();
    if (sig.complete && sig.naturalWidth) {
      const w = 560;
      const h = (w * sig.naturalHeight) / sig.naturalWidth;
      const t = document.createElement('canvas');
      t.width = w;
      t.height = Math.round(h);
      const c = t.getContext('2d')!;
      c.drawImage(sig, 0, 0, w, h);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#e9e1d0';
      c.fillRect(0, 0, w, h);
      g.drawImage(t, 512 - w / 2, 300 - h / 2 + 10);
    }
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--tan-band').trim() || '#d5c9b1';
    g.textAlign = 'center';
    g.font = '650 132px "TJR Display", Arial, sans-serif';
    g.fillText(year, 512, 790);
    g.font = '500 34px "Geist Variable", Arial, sans-serif';
    g.fillText('DMC Canadian Champion', 512, 850);

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    onReady();
  };
  sig.onload = paint;
  sig.src = signature;

  return {
    label(y) {
      year = y;
      paint();
    },
    resize() {
      const px = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2));
      if (px && canvas.width !== px) {
        canvas.width = canvas.height = px;
        gl.viewport(0, 0, px, px);
      }
    },
    draw(rot, needle, light) {
      gl.uniform1f(uRot, rot);
      gl.uniform1f(uNeedle, needle);
      gl.uniform2f(uLight, light[0], light[1]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
