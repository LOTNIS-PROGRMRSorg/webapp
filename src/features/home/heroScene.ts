/**
 * The home hero's depth scene: a photograph drawn on the graphics card with a sense of near and far, so the
 * foreground drifts a little more than the horizon as the pointer moves, and one place melts into the next when
 * the visitor switches between spaces, events and services.
 *
 * It is one full-screen quad and one shader, so it is written against WebGL directly (about 3 KB) rather than
 * pulling in a 3D engine. It draws only while something is moving, and stops completely when the hero is still,
 * off screen or in a background tab.
 */
const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `
precision mediump float;
varying vec2 v;
uniform sampler2D a, b;
uniform vec2 view, sizeA, sizeB, mouse;
uniform float mixv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
vec2 cover(vec2 uv, vec2 size){
  float rv = view.x / view.y, ri = size.x / size.y;
  vec2 s = rv > ri ? vec2(1., ri / rv) : vec2(rv / ri, 1.);
  return (uv - .5) * s * .95 + .5;
}
/* Near the floor and the frame's edges is close to us; the middle distance is far. */
float depth(vec2 uv){ return clamp((1. - uv.y) * .85 + pow(abs(uv.x - .5) * 2., 2.) * .55, 0., 1.); }
void main(){
  vec2 par = mouse * (depth(v) - .35) * .022;
  float n = noise(v * vec2(view.x / view.y, 1.) * 2.4);
  float edge = smoothstep(0., 1., mixv * 1.7 - (v.x * .35 + n * .35));
  float push = edge * (1. - edge);
  vec3 ca = texture2D(a, cover(v + par + vec2(push * .06, 0.), sizeA)).rgb;
  vec3 cb = texture2D(b, cover(v + par - vec2(push * .06, 0.), sizeB)).rgb;
  gl_FragColor = vec4(mix(ca, cb, edge), 1.);
}`;

export type HeroScene = { show: (src: string) => void; destroy: () => void };

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** Returns null when the device can't or shouldn't run it; the plain photograph underneath simply stays. */
export async function createHeroScene(canvas: HTMLCanvasElement, first: string): Promise<HeroScene | null> {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uni = {
    a: u('a'),
    b: u('b'),
    view: u('view'),
    sa: u('sizeA'),
    sb: u('sizeB'),
    mouse: u('mouse'),
    mix: u('mixv'),
  };

  type Tex = { tex: WebGLTexture; w: number; h: number };
  const cache = new Map<string, Tex>();
  const texture = async (src: string): Promise<Tex> => {
    const hit = cache.get(src);
    if (hit) return hit;
    const img = await loadImage(src);
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, val] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, val);
    const entry = { tex, w: img.naturalWidth, h: img.naturalHeight };
    cache.set(src, entry);
    return entry;
  };

  let from: Tex;
  try {
    from = await texture(first);
  } catch {
    return null;
  }
  let to = from;
  let progress = 1;
  let started = 0;
  let wanted = first;
  const target = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0 };
  let raf = 0;
  let visible = true;
  let dead = false;

  const draw = (now: number) => {
    raf = 0;
    if (dead || !visible) return;
    if (progress < 1) {
      const t = Math.min(1, (now - started) / 1300);
      progress = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      if (t >= 1) {
        progress = 1;
        from = to;
      }
    }
    mouse.x += (target.x - mouse.x) * 0.06;
    mouse.y += (target.y - mouse.y) * 0.06;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.tex);
    gl.uniform1i(uni.a, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, to.tex);
    gl.uniform1i(uni.b, 1);
    gl.uniform2f(uni.view, canvas.width, canvas.height);
    gl.uniform2f(uni.sa, from.w, from.h);
    gl.uniform2f(uni.sb, to.w, to.h);
    gl.uniform2f(uni.mouse, mouse.x, mouse.y);
    gl.uniform1f(uni.mix, progress);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const moving = Math.abs(target.x - mouse.x) + Math.abs(target.y - mouse.y) > 0.002;
    if (progress < 1 || moving) wake();
  };
  const wake = () => {
    if (!raf && !dead) raf = requestAnimationFrame(draw);
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    wake();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
  });
  io.observe(canvas);
  const onMove = (e: PointerEvent) => {
    if (!visible || e.pointerType !== 'mouse') return;
    target.x = (e.clientX / window.innerWidth - 0.5) * 2;
    target.y = (0.5 - e.clientY / window.innerHeight) * 2;
    wake();
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  resize();

  return {
    show(src) {
      if (src === wanted) return;
      wanted = src;
      texture(src)
        .then((next) => {
          if (dead || src !== wanted) return;
          from = progress > 0.5 ? to : from;
          to = next;
          progress = 0;
          started = performance.now();
          wake();
        })
        .catch(() => {});
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
