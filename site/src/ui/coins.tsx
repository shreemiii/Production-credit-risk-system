"use client";

import { useEffect, useRef, useState } from "react";

import { outcomes, type Batch } from "@/lib/risk";

const COUNT = 1000;
const SIDES = 28;
const FLIGHT = 1.5; // seconds one coin takes to reach its new place
const KINDS = ["Approved, repaid", "Approved, then defaulted", "Declined, would have repaid", "Declined, would have defaulted"];

/* ---- small matrix helpers (column-major) ---- */
type M = Float32Array;
const multiply = (a: M, b: M): M => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
const perspective = (fov: number, aspect: number, near: number, far: number): M => {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
};
const unit = (v: number[]) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lookAt = (eye: number[], at: number[]): M => {
  const z = unit(eye.map((e, i) => e - at[i])), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
};

/** One coin: two faces, a bevel on each side and a rim. Position and normal, six numbers a corner. */
function coinMesh() {
  const out: number[] = [], R = 0.44, B = 0.39, H = 0.075, h = 0.05;
  const at = (i: number, r: number, y: number) => { const a = (i / SIDES) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  const side = (i: number, ny: number, nr: number) => { const a = (i / SIDES) * Math.PI * 2; return [Math.cos(a) * nr, ny, Math.sin(a) * nr]; };
  const quad = (i: number, r1: number, y1: number, r2: number, y2: number, ny: number, nr: number) => {
    const a = [...at(i, r1, y1), ...side(i, ny, nr)], b = [...at(i + 1, r1, y1), ...side(i + 1, ny, nr)];
    const c = [...at(i, r2, y2), ...side(i, ny, nr)], d = [...at(i + 1, r2, y2), ...side(i + 1, ny, nr)];
    out.push(...a, ...c, ...b, ...b, ...c, ...d);
  };
  for (let i = 0; i < SIDES; i++) {
    out.push(0, H, 0, 0, 1, 0, ...at(i, B, H), 0, 1, 0, ...at(i + 1, B, H), 0, 1, 0);
    out.push(0, -H, 0, 0, -1, 0, ...at(i, B, -H), 0, -1, 0, ...at(i + 1, B, -H), 0, -1, 0);
    quad(i, B, H, R, h, 0.7, 0.7); quad(i, R, h, R, -h, 0, 1); quad(i, R, -h, B, -H, -0.7, 0.7);
  }
  return new Float32Array(out);
}

const COIN_V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 place; layout(location=3) in vec4 look; // xyz + spin, tilt + tint + fade + seed
uniform mat4 view; uniform float mirror;
out vec3 w, nw, local; out vec4 l; flat out float side;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
void main(){
  mat3 r=ry(place.w)*rx(look.x);
  vec3 q=r*p+place.xyz; vec3 m=r*n;
  if(mirror>0.5){q.y=-q.y;m.y=-m.y;}
  w=q;nw=m;local=p;l=look;side=abs(n.y)>0.9?1.0:0.0;
  gl_Position=view*vec4(q,1);
}`;
const COIN_F = `#version 300 es
precision highp float;
in vec3 w,nw,local; in vec4 l; flat in float side;
uniform vec3 eye; uniform float mirror;
out vec4 color;
vec3 studio(vec3 d){ // a warm room with one tall window, one strip light and a dark floor
  float up=d.y*.5+.5;
  vec3 c=mix(vec3(.10,.05,.02),vec3(.80,.52,.27),smoothstep(.25,1.,up));
  c+=vec3(1.05,.74,.42)*smoothstep(-.1,1.,-d.z)*smoothstep(.0,.5,d.y);
  c+=vec3(1.9,1.55,1.1)*smoothstep(.80,.97,dot(d,normalize(vec3(-.45,.75,-.35))));
  c+=vec3(1.5,.95,.5)*smoothstep(.03,.0,abs(d.x*.8+d.z*.5-.28))*smoothstep(.15,.7,d.y);
  c+=vec3(.7,.35,.15)*smoothstep(.6,.95,dot(d,normalize(vec3(.85,.25,.4))));
  return c;
}
void main(){
  vec3 n=normalize(nw); float r=length(local.xz)/.39, a=atan(local.z,local.x);
  float cut=0.;
  float near=1.-smoothstep(48.,72.,length(eye-w));
  if(side>.5){ // engraved face: a ring of beads round a rosette
    float bead=smoothstep(.75,.0,abs(r-.86)*9.)*(.6+.4*cos(a*24.));
    float rose=sin(r*15.+sin(a*6.)*2.2)*smoothstep(.76,.66,r)*smoothstep(.08,.2,r);
    cut=(rose*.5+bead)*near;
    n=normalize(n+vec3(cos(a),0.,sin(a))*(rose*.20+bead*.30)*near);
  }
  vec3 v=normalize(eye-w), d=reflect(-v,n);
  float face=max(dot(n,v),0.);
  vec3 gold=vec3(1.,.66,.27), teal=vec3(.10,.78,.71);
  vec3 f=mix(gold,teal,l.y);
  vec3 c=studio(d)*mix(f,vec3(1.),pow(1.-face,5.)*.6)*1.25;
  c+=f*(.12+.10*cut);
  c+=teal*l.y*(.42+.35*pow(1.-face,2.));
  float fog=smoothstep(34.,90.,length(eye-w));
  c=mix(c,vec3(.135,.062,.022),fog*.45)*l.z;
  if(mirror>.5) c*=.22*smoothstep(-3.5,.0,w.y);
  color=vec4(c/(1.+c*.32),mirror>.5?.9:1.);
}`;
const BEAM_V = `#version 300 es
layout(location=0) in vec2 c; layout(location=2) in vec4 place; layout(location=3) in vec4 look;
uniform mat4 view; uniform vec3 across;
out vec2 u; out float k;
void main(){ u=c; k=look.y*look.z; float top=place.y+.1;
  vec3 q=vec3(place.x,0,place.z)+across*(c.x*.5)*(.55)+vec3(0,c.y*top*1.9,0);
  gl_Position=view*vec4(q,1); if(k<.02) gl_Position=vec4(2,2,2,1); }`;
const BEAM_F = `#version 300 es
precision highp float; in vec2 u; in float k; out vec4 color;
void main(){ float s=exp(-u.x*u.x*9.)*pow(1.-u.y,1.4)*k; color=vec4(vec3(.18,.95,.86)*s*.42,0.); }`;
const FLOOR_V = `#version 300 es
layout(location=0) in vec2 c; uniform mat4 view; uniform vec4 disc; out vec2 u;
void main(){ u=c*1.25; gl_Position=view*vec4(disc.x+u.x*disc.z,disc.y,disc.w+u.y*disc.z,1); }`;
const FLOOR_F = `#version 300 es
precision highp float; in vec2 u; uniform float glow; out vec4 color;
void main(){ float r=length(u), a=atan(u.y,u.x), e=fwidth(r);
  float line=smoothstep(e*1.8,0.,abs(r-1.045))+.45*smoothstep(e*1.4,0.,abs(r-1.085));
  float tick=smoothstep(.012,.0,abs(r-1.12)-.012)*smoothstep(.75,.95,cos(a*120.));
  vec3 g=vec3(.95,.70,.36)*(line*.9+tick*.55);
  g+=vec3(.55,.26,.08)*exp(-r*r*2.6)*.34*glow;
  color=vec4(g,0.); }`;

function program(gl: WebGL2RenderingContext, v: string, f: string) {
  const p = gl.createProgram()!;
  for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, text); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
  return (name: string) => (name === "" ? p : gl.getUniformLocation(p, name)) as WebGLProgram & WebGLUniformLocation;
}

const random = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffled = (n: number, seed: number) => { const r = random(seed), a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SPACING = 0.54;
const radiusOf = (n: number) => SPACING * Math.sqrt(n);
/** Where the two groups sit. On a tall screen the declined group moves in front instead of beside. */
const centers = (tall: boolean) => (tall ? { approved: [0, -8], declined: [0, 24] } : { approved: [-2, 0], declined: [23.5, 5] });

type Target = { x: number; z: number; kind: number };
function arrange(batch: Batch, tall: boolean, seed: number): Target[] {
  const o = outcomes(batch), c = centers(tall), out: Target[] = [];
  const group = (total: number, defaults: number, center: number[], first: number, s: number) => {
    const bad = new Set(shuffled(total, s).slice(0, defaults));
    for (let i = 0; i < total; i++) {
      const r = SPACING * Math.sqrt(i + 0.5), a = i * 2.399963;
      out.push({ x: center[0] + Math.cos(a) * r, z: center[1] + Math.sin(a) * r, kind: first + (bad.has(i) ? 1 : 0) });
    }
  };
  group(batch.approved, o.approvedDefaults, c.approved, 0, seed);
  group(o.declined, o.declinedDefaults, c.declined, 2, seed + 7);
  return out;
}

type Label = { x: number; y: number };

export function Coins({ batch }: { batch: Batch }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const change = useRef<((b: Batch) => void) | null>(null);
  const current = useRef(batch);
  const [tip, setTip] = useState<{ x: number; y: number; kind: number; flip: boolean } | null>(null);
  const [labels, setLabels] = useState<{ approved: Label; declined: Label } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    current.current = batch;
    change.current?.(batch);
  }, [batch]);

  useEffect(() => {
    const el = canvas.current!, host = box.current!;
    const gl = el.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    let setup: { coin: ReturnType<typeof program>; beam: ReturnType<typeof program>; floor: ReturnType<typeof program> };
    try {
      if (!gl) throw new Error("no WebGL2");
      setup = { coin: program(gl, COIN_V, COIN_F), beam: program(gl, BEAM_V, BEAM_F), floor: program(gl, FLOOR_V, FLOOR_F) };
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mesh = coinMesh(), corners = mesh.length / 6;
    const data = new Float32Array(COUNT * 8), live = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, live); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    const instanced = (shape: Float32Array, sizes: number[]) => {
      const vao = gl.createVertexArray()!, b = gl.createBuffer()!, stride = sizes.reduce((a, s) => a + s, 0) * 4;
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
      sizes.reduce((from, s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, stride, from * 4); return from + s; }, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, live);
      for (const [i, from] of [[2, 0], [3, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, from); gl.vertexAttribDivisor(i, 1); }
      return vao;
    };
    const coinArray = instanced(mesh, [3, 3]);
    const beamArray = instanced(new Float32Array([-1, 0, 1, 0, -1, 1, -1, 1, 1, 0, 1, 1]), [2]);
    const floorArray = instanced(new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), [2]);

    const seeds = Float32Array.from({ length: COUNT }, ((r) => () => r())(random(11)));
    let tall = host.clientWidth < 760, seed = 3;
    let to = arrange(current.current, tall, seed);
    let from = to.map((t, i) => ({ x: t.x, z: t.z, y: 20 + seeds[i] * 16, tint: t.kind % 2, tilt: seeds[i] * 6 }));
    let began = performance.now(), now = began, frame = 0, visible = true, width = 0, height = 0;
    const pointer = { x: 0, y: 0, dx: 0, dy: 0 };
    const spots = new Float32Array(COUNT * 3);
    let matrix: M = new Float32Array(16);

    const pose = (i: number) => {
      const t = to[i], f = from[i], delay = seeds[i] * 0.9;
      const k = still ? 1 : Math.min(1, Math.max(0, ((now - began) / 1000 - delay) / FLIGHT)), e = 1 - (1 - k) ** 3;
      const bad = t.kind % 2, time = still ? 0 : now / 1000;
      const restY = bad ? 1.35 + Math.sin(time * 0.9 + seeds[i] * 40) * 0.16 : 0.08;
      const hop = f.y > 15 ? 0 : Math.sin(e * Math.PI) * Math.min(4, Math.hypot(t.x - f.x, t.z - f.z) * 0.22);
      return {
        x: f.x + (t.x - f.x) * e, z: f.z + (t.z - f.z) * e, y: f.y + (restY - f.y) * e + hop,
        tint: f.tint + (bad - f.tint) * e, tilt: bad ? f.tilt + (Math.PI / 2 - 0.25 - f.tilt) * e : f.tilt * (1 - e),
        spin: bad ? time * 0.7 * e + seeds[i] * 6 : seeds[i] * 6,
      };
    };

    const resize = () => {
      width = host.clientWidth; height = host.clientHeight;
      const ratio = Math.min(devicePixelRatio, 1.75);
      el.width = Math.round(width * ratio); el.height = Math.round(height * ratio);
      if (width < 760 !== tall) { tall = width < 760; to = arrange(current.current, tall, seed); }
      draw();
    };

    function draw() {
      const aspect = width / height;
      pointer.x += (pointer.dx - pointer.x) * 0.05; pointer.y += (pointer.dy - pointer.y) * 0.05;
      const sway = still ? 0 : Math.sin(now / 9000) * 1.2;
      // Pull back until both groups fit, whatever the shape of the window.
      const far = tall ? Math.max(1, 0.54 / aspect) : Math.max(1, 1.6 / aspect);
      const at = tall ? [0, 0, 11] : [5, 0, -9.5];
      const eye = tall ? [pointer.x * 2 + sway, 50 * far + pointer.y, 43 * far + 11] : [5 + pointer.x * 4 + sway, 24 * far + pointer.y * 2, 46 * far];
      const view = lookAt(eye, at);
      matrix = multiply(perspective(0.72, aspect, 1, 240), view);
      for (let i = 0; i < COUNT; i++) {
        const p = pose(i);
        data.set([p.x, p.y, p.z, p.spin, p.tilt, p.tint, 1, seeds[i]], i * 8);
        spots.set([p.x, p.y, p.z], i * 3);
      }
      gl!.bindBuffer(gl!.ARRAY_BUFFER, live); gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, data);
      gl!.viewport(0, 0, el.width, el.height); gl!.clearColor(0, 0, 0, 0); gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.enable(gl!.DEPTH_TEST);
      gl!.disable(gl!.BLEND);
      const coins = (mirror: number) => {
        gl!.useProgram(setup.coin("")); gl!.uniformMatrix4fv(setup.coin("view"), false, matrix); gl!.uniform3fv(setup.coin("eye"), eye); gl!.uniform1f(setup.coin("mirror"), mirror);
        gl!.bindVertexArray(coinArray); gl!.drawArraysInstanced(gl!.TRIANGLES, 0, corners, COUNT);
      };
      coins(1);
      gl!.clear(gl!.DEPTH_BUFFER_BIT);
      gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE); gl!.depthMask(false);
      const c = centers(tall), b = current.current;
      gl!.useProgram(setup.floor("")); gl!.uniformMatrix4fv(setup.floor("view"), false, matrix); gl!.bindVertexArray(floorArray);
      for (const [center, n] of [[c.approved, b.approved], [c.declined, b.n - b.approved]] as const) {
        gl!.uniform4f(setup.floor("disc"), center[0], 0, radiusOf(n), center[1]); gl!.uniform1f(setup.floor("glow"), 1);
        gl!.drawArrays(gl!.TRIANGLES, 0, 6);
      }
      gl!.depthMask(true); gl!.disable(gl!.BLEND);
      coins(0);
      gl!.enable(gl!.BLEND); gl!.depthMask(false);
      gl!.useProgram(setup.beam("")); gl!.uniformMatrix4fv(setup.beam("view"), false, matrix); gl!.uniform3f(setup.beam("across"), view[0], view[4], view[8]);
      gl!.bindVertexArray(beamArray); gl!.drawArraysInstanced(gl!.TRIANGLES, 0, 6, COUNT);
      gl!.depthMask(true);
    }

    const project = (x: number, y: number, z: number) => {
      const m = matrix, w = m[3] * x + m[7] * y + m[11] * z + m[15];
      return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * width, y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * height };
    };
    let lastLabels = 0;
    const placeLabels = () => {
      const c = centers(tall), b = current.current;
      setLabels({ approved: project(c.approved[0], 0, c.approved[1] + radiusOf(b.approved) * 1.13), declined: project(c.declined[0], 0, c.declined[1] + radiusOf(b.n - b.approved) * 1.16) });
    };
    const loop = (t: number) => {
      now = t; draw();
      if (t - lastLabels > 60) { lastLabels = t; placeLabels(); }
      if (visible && !still) frame = requestAnimationFrame(loop);
    };
    change.current = (next) => {
      now = performance.now();
      from = to.map((_, i) => { const p = pose(i); return { x: p.x, z: p.z, y: Math.min(p.y, 14), tint: p.tint, tilt: p.tilt % (Math.PI * 2) }; });
      seed += 1; to = arrange(next, tall, seed); began = now;
      if (still) { draw(); placeLabels(); }
    };
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      pointer.dx = (x / r.width - 0.5) * 2; pointer.dy = (y / r.height - 0.5) * 2;
      let best = 15 ** 2, hit = -1;
      for (let i = 0; i < COUNT; i++) {
        const p = project(spots[i * 3], spots[i * 3 + 1], spots[i * 3 + 2]), d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < best) { best = d; hit = i; }
      }
      setTip(hit < 0 ? null : { x, y, kind: to[hit].kind, flip: x > r.width - 260 });
    };
    const leave = () => { setTip(null); pointer.dx = pointer.dy = 0; };
    const seen = new IntersectionObserver(([entry]) => {
      const was = visible; visible = entry.isIntersecting;
      if (visible && !was && !still) frame = requestAnimationFrame(loop);
    });
    const sizes = new ResizeObserver(() => { resize(); placeLabels(); });
    sizes.observe(host); seen.observe(host);
    host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave);
    if (!still) frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame); sizes.disconnect(); seen.disconnect(); change.current = null;
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave);
    };
  }, []);

  const o = outcomes(batch);
  const totals = [o.approvedRepaid, o.approvedDefaults, o.declinedRepaid, o.declinedDefaults];
  return (
    <div className="coins" ref={box}>
      <canvas ref={canvas} role="img" aria-label={`${batch.name}: ${batch.approved} of ${batch.n} applicants approved, ${o.approvedDefaults} of those defaulted. ${o.declined} declined, ${o.declinedDefaults} of those would have defaulted.`} />
      {labels && !failed ? (
        <>
          <p className="coin-label" style={{ left: labels.approved.x, top: labels.approved.y }}><strong>{batch.approved} approved</strong><span>{o.approvedDefaults} defaulted</span></p>
          <p className="coin-label" style={{ left: labels.declined.x, top: labels.declined.y }}><strong>{o.declined} declined</strong><span>{o.declinedDefaults} would have defaulted</span></p>
        </>
      ) : null}
      {failed ? <p className="coin-fallback">{batch.approved} approved, {o.approvedDefaults} of them defaulted. {o.declined} declined, {o.declinedDefaults} of them would have defaulted.</p> : null}
      {tip ? <p className="tip" data-flip={tip.flip || undefined} style={{ left: tip.x, top: tip.y }}><strong>{KINDS[tip.kind]}</strong><span>One of {totals[tip.kind]} in {batch.name.toLowerCase()}</span></p> : null}
    </div>
  );
}
