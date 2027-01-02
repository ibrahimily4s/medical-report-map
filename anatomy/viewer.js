// 3D stage. Every layer is one merged mesh; each vertex carries its structure id and a small
// state texture says whether that structure is solid, see-through, hidden or highlighted.
import * as THREE from './lib/three.module.min.js';
import { OrbitControls } from './lib/OrbitControls.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { MeshoptDecoder } from './lib/meshopt_decoder.module.js';

import { buildScene, moveFlows } from './micro.js?b1798895699';

const TW = 128;
export const FLAG = { none: 0, sel: 1, right: 3, wrong: 4 };

export function createViewer(canvas, parts, trouble = () => {}) {
  const count = parts.length * 2, TH = Math.ceil(count / TW);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  canvas.addEventListener('webglcontextlost', () => trouble('the phone ran out of graphics memory'));
  renderer.debug.onShaderError = (gl, prog, vs, fs) => { const m = (gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog) || 'graphics error').slice(0, 160); console.error(m); trouble(m); };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .02, 12);
  cam.position.set(0, .95, 4.2);
  const ctl = new OrbitControls(cam, canvas);
  ctl.target.set(0, .9, 0); ctl.enableDamping = true; ctl.dampingFactor = .12; ctl.minDistance = .06; ctl.maxDistance = 7; ctl.zoomToCursor = true;
  ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  scene.add(new THREE.HemisphereLight(0xffffff, 0x556666, 2.2)); const sun = new THREE.DirectionalLight(0xffffff, 2); cam.add(sun); sun.position.set(.4, .6, 1); scene.add(cam);

  // state + explode textures
  const state = new Uint8Array(TW * TH * 4), off = new Float32Array(TW * TH * 4);
  const sTex = new THREE.DataTexture(state, TW, TH), oTex = new THREE.DataTexture(off, TW, TH, THREE.RGBAFormat, THREE.FloatType);
  const PUSH = { skin: 1.7, fascia: 1.45, muscle: 1.2, bursa: 1, artery: .8, vein: .8, nerve: .8, lymph: .9, attach: .5, bone: .5, joint: .55 };
  parts.forEach((p, i) => {
    for (const s of [0, 1]) {
      const c = p.a.map((x, j) => (x + p.b[j]) / 2), k = (i * 2 + s) * 4, g = (PUSH[p.L] ?? .9) - (p.d ? p.d * .12 : 0);
      off.set([c[0] * (s ? -1 : 1) * 1.5 * g, (c[1] - .95) * .45, (c[2] + .01) * 3 * g, 0], k);
    }
  });
  oTex.needsUpdate = true; const off0 = off.slice();
  // pull one organ apart around its own middle, with everything else left in place
  const around = (ks, mid) => { if (!ks) off.set(off0); else { off.fill(0); for (const k of ks) { const p = parts[k >> 1], f = p.m && k & 1 ? -1 : 1, c = p.a.map((x, j) => (x + p.b[j]) / 2); c[0] *= f; off.set([0, 1, 2].map(j => (c[j] - mid[j]) * 1.7).concat(0), k * 4); } } oTex.needsUpdate = true; };

  const U = { st: { value: sTex }, of: { value: oTex }, ex: { value: 0 }, clip: { value: new THREE.Vector4(0, 0, 0, 1e3) }, clipOn: { value: 0 }, pulse: { value: 0 } };
  const vert = `
    attribute float pid; attribute vec4 col; uniform sampler2D st, of; uniform float ex, side, pass;
    varying vec3 vN, vP, vC; varying vec4 vS; flat varying float vK;
    void main(){
      int k=int(pid+.5)*2+int(side); ivec2 uv=ivec2(k%${TW},k/${TW});
      vec4 s=texelFetch(st,uv,0); vS=s; vK=float(k); vC=col.rgb;
      bool solid=s.r>.9, ghost=s.r>.1&&!solid;
      vec4 w=modelMatrix*vec4(position,1.); w.xyz+=texelFetch(of,uv,0).xyz*ex; vP=w.xyz;
      vN=mat3(modelMatrix)*normal;
      gl_Position=(pass>.5&&pass<1.5?ghost:solid)?projectionMatrix*viewMatrix*w:vec4(2.,2.,2.,1.);
    }`;
  const clipF = `if(clipOn>.5&&dot(vP,clip.xyz)>clip.w) discard;`;
  const frag = `
    uniform vec4 clip; uniform float clipOn, pass, pulse;
    varying vec3 vN, vP, vC; varying vec4 vS; flat varying float vK;
    float h(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){
      ${clipF}
      if(pass>1.5){float k=vK+1.; gl_FragColor=vec4(mod(k,256.)/255.,floor(k/256.)/255.,0.,1.); return;}
      vec3 V=normalize(cameraPosition-vP), N=normalize(vN); float fl=floor(vS.g*255.+.5);
      vec3 mint=vec3(.08,.80,.62), c=vC*(.93+.14*h(vec3(vK,3.,7.)));
      if(fl>.5&&fl<1.5) c=mix(c,mint,.62+.3*pulse); else if(fl>2.5&&fl<3.5) c=mix(c,vec3(.25,.85,.5),.8); else if(fl>3.5) c=mix(c,vec3(1.,.25,.2),.8);
      bool back=dot(N,V)<0.;
      if(pass>.5){ // see-through shell
        float e=1.-abs(dot(N,V)); float a=.045+.5*e*e*e; if(fl>.5) a=.16+.6*e*e;
        a=.06+.42*e*e; if(fl>.5) a=.3+.6*e; gl_FragColor=vec4(fl>.5?c:mix(c*.72,vec3(.42,.49,.58),.72),a); return;
      }
      if(back){ if(clipOn>.5){gl_FragColor=vec4(c*.72+.05,1.);return;} N=-N; }
      vec3 R=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])), Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      vec3 L=normalize(V+R*-.55+Up*.75), H=normalize(L+V);
      float d=max(dot(N,L),0.), sky=.5+.5*N.y, f=1.-max(dot(N,V),0.);
      float gr=ns(vP*vec3(420.,110.,420.))*.6+ns(vP*900.)*.4;
      c*=.88+.22*gr;
      vec3 o=c*(.26+.20*sky+.78*d)+vec3(1.,.97,.92)*pow(max(dot(N,H),0.),38.)*.16;
      o*=1.-.38*f*f; o*=1.-.18*pow(f,3.);
      if(fl>.5) o+=c*.22;
      gl_FragColor=vec4(pow(o,vec3(.92)),1.);
    }`;
  const mk = (side, pass) => new THREE.ShaderMaterial({
    uniforms: { ...U, side: { value: side }, pass: { value: pass } }, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
    transparent: pass === 1, depthWrite: pass !== 1, blending: pass === 2 ? THREE.NoBlending : THREE.NormalBlending,
  });
  const M = [0, 1].map(s => [mk(s, 0), mk(s, 1), mk(s, 2)]);

  // loading
  const loader = new GLTFLoader(); // falls back to a plain JavaScript decoder where WebAssembly is blocked
  const ready = MeshoptDecoder.ready.then(() => MeshoptDecoder.supported ? MeshoptDecoder : Promise.reject()).catch(() => import('./meshopt_decoder_reference.js').then(m => m.MeshoptDecoder)).then(d => loader.setMeshoptDecoder(d));
  const meshes = []; // {L, side, pair, solid, ghost}
  async function addLayer(L, buf) {
    await ready; const g = await loader.parseAsync(buf, ''); g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry; geo.setAttribute('pid', geo.attributes._id); geo.setAttribute('col', geo.attributes.color); geo.deleteAttribute('_id'); geo.deleteAttribute('color');
      let pair = false; for (let q = o; q; q = q.parent) if (q.name.startsWith('pair')) pair = true;
      for (const s of pair ? [0, 1] : [0]) {
        const root = new THREE.Group(); if (s) root.scale.x = -1;
        const r = { L, side: s };
        for (const t of [0, 1]) {
          const m = new THREE.Mesh(geo, M[s][t]); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.frustumCulled = false; m.renderOrder = t; root.add(m); r[t ? 'ghost' : 'solid'] = m;
        }
        scene.add(root); root.updateMatrixWorld(true); meshes.push(r);
      }
    });
    sync();
  }
  // which merged meshes need drawing at all
  const layerOf = parts.map(p => p.L); let usage = {};
  function setState(vis, flag) {
    usage = {};
    for (let k = 0; k < count; k++) {
      const v = vis[k]; state[k * 4] = v === 2 ? 255 : v === 1 ? 128 : 0; state[k * 4 + 1] = flag[k];
      if (v) { const q = usage[layerOf[k >> 1] + (k & 1)] ??= [0, 0]; q[v === 2 ? 0 : 1] = 1; }
    }
    sTex.needsUpdate = true; sync();
  }
  function sync() { for (const m of meshes) { const u = usage[m.L + m.side]; m.solid.visible = !!u?.[0]; m.ghost.visible = !!u?.[1]; } draw(); }

  // markers for conditions (stones, clot, fracture line)
  const marks = new THREE.Group(); scene.add(marks);
  function setMarks(list) {
    marks.clear();
    for (const q of list) {
      const mat = new THREE.MeshLambertMaterial({ color: q.c, emissive: q.c, emissiveIntensity: .25 });
      const geo = q.k === 'band' ? new THREE.TorusGeometry(q.r, .0011, 8, 40) : new THREE.IcosahedronGeometry(q.r, 3);
      const m = new THREE.Mesh(geo, mat); m.position.set(...q.p);
      if (q.q) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...q.q).normalize());
      marks.add(m);
    }
    draw();
  }

  // microscopic level: a separate small scene with the same camera and controls
  let mic = null, micFrom = null; const micCache = new Map();
  function enterMicro(def) {
    if (!micFrom) micFrom = { p: cam.position.toArray(), t: ctl.target.toArray() };
    let m = micCache.get(def.id);
    if (!m) {
      const b = buildScene(def), sc = new THREE.Scene(); sc.add(b.root, new THREE.HemisphereLight(0xffffff, 0x3c5a5a, 1.9)); const L = new THREE.DirectionalLight(0xfff6ea, 2.3); L.position.set(-1, 2, 2.4); sc.add(L); const R = new THREE.DirectionalLight(0x9fe8e0, .9); R.position.set(2, -.5, -2); sc.add(R);
      b.meshes.forEach(q => { q.userData.id = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { k: { value: q.userData.i + 1 } }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(k/255.,0.,0.,1.);}', blending: THREE.NoBlending }); q.userData.m = q.material; q.userData.o = q.material.opacity; });
      m = { sc, ...b }; micCache.set(def.id, m); if (micCache.size > 5) { const [k, old] = micCache.entries().next().value; if (k !== def.id) { old.sc.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); micCache.delete(k); } }
    }
    mic = m; moveFlows(mic.flows, 0); fly = null; const d = new THREE.Vector3(...def.v).normalize().multiplyScalar(5); cam.position.copy(d); ctl.target.set(0, 0, 0); ctl.minDistance = .5; mic.fit = () => flyTo(mic.box, def.v, def.grow || 1.06, 900); glow(-1); draw();
  }
  function leaveMicro() { if (!mic) return; mic = null; ctl.minDistance = .06; fly = null; if (micFrom) { cam.position.fromArray(micFrom.p); ctl.target.fromArray(micFrom.t); micFrom = null; ctl.update(); } draw(); }
  function glow(i) { if (!mic) return; for (const q of mic.meshes) { const on = q.userData.i === i, m = q.material, o = q.userData.o; m.emissive.set(on ? 0x35f0c8 : 0); m.emissiveIntensity = on ? .55 : 0; const f = i >= 0 && !on ? .28 : o, t = f < 1; m.opacity = i < 0 ? o : on ? Math.max(o, .9) : Math.min(o, .2); if (m.transparent !== (m.opacity < 1)) { m.transparent = m.opacity < 1; m.needsUpdate = true; } m.depthWrite = m.opacity >= .8; q.renderOrder = m.opacity < 1 ? 2 : 0; } draw(); }

  // render on demand
  let dirty = true, fly = null, pulseEnd = 0, W = 1, H = 1, dpr = 1, slow = false, last = 0; const onMove = [];
  const draw = () => { dirty = true; };
  ctl.addEventListener('change', () => { dirty = true; onMove.forEach(f => f()); });
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function size() {
    const r = canvas.parentElement.getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, slow ? 1.25 : 2);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); render(); onMove.forEach(f => f());
  }
  const ro = new ResizeObserver(size); ro.observe(canvas.parentElement);
  const render = () => { renderer.render(mic ? mic.sc : scene, cam); dirty = false; };
  let slowN = 0;
  renderer.setAnimationLoop(t => {
    const dt = t - last; last = t;
    if (fly) {
      const a = Math.min(1, (t - (fly.t0 ??= t)) / fly.ms), e = a < .5 ? 4 * a ** 3 : 1 - (-2 * a + 2) ** 3 / 2;
      ctl.target.lerpVectors(fly.a, fly.b, e);
      const sp = new THREE.Spherical(THREE.MathUtils.lerp(fly.s0.radius, fly.s1.radius, e), THREE.MathUtils.lerp(fly.s0.phi, fly.s1.phi, e), THREE.MathUtils.lerp(fly.s0.theta, fly.s1.theta, e));
      cam.position.setFromSpherical(sp).add(ctl.target); if (a >= 1) fly = null; dirty = true; cam.lookAt(ctl.target);
      onMove.forEach(f => f());
    } else ctl.update();
    if (t < pulseEnd) { U.pulse.value = .5 + .5 * Math.sin(t / 190); dirty = true; } else if (U.pulse.value) { U.pulse.value = 0; dirty = true; }
    if (mic?.flows.length && !calm) { moveFlows(mic.flows, t); dirty = true; }
    if (dirty) { render(); if (!slow && dt > 45 && dt < 400 && ++slowN > 14) { slow = true; size(); } }
  });
  let padFn = null;
  function turn(dir) { const s0 = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), s1 = new THREE.Spherical().setFromVector3(new THREE.Vector3(...dir).normalize().multiplyScalar(s0.radius)); while (s1.theta - s0.theta > Math.PI) s1.theta -= 2 * Math.PI; while (s1.theta - s0.theta < -Math.PI) s1.theta += 2 * Math.PI; fly = { a: ctl.target.clone(), b: ctl.target.clone(), s0, s1, ms: calm ? 1 : 650 }; }
  function flyTo(box, dir, grow = 1.15, ms = 700) {
    const c = new THREE.Vector3((box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2, (box[0][2] + box[1][2]) / 2);
    const sz = [0, 1, 2].map(i => box[1][i] - box[0][i]);
    const v = dir ? new THREE.Vector3(...dir).normalize() : cam.position.clone().sub(ctl.target).normalize();
    const w = Math.abs(v.z) * sz[0] + Math.abs(v.x) * sz[2], h = sz[1] + Math.abs(v.y) * sz[2], tan = Math.tan(cam.fov * Math.PI / 360);
    const pad = Math.min(.62, (padFn?.() || 0) / H); // keep clear of the card at the bottom
    const dist = Math.max(.1, Math.max(h / 2 / tan / (1 - pad), w / 2 / tan / cam.aspect, .02 / tan) * grow + Math.max(...sz) * .25); c.y -= pad * dist * tan * Math.sqrt(1 - Math.min(.99, v.y * v.y));
    const s0 = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), s1 = new THREE.Spherical().setFromVector3(v.multiplyScalar(dist)); s1.makeSafe();
    while (s1.theta - s0.theta > Math.PI) s1.theta -= 2 * Math.PI; while (s1.theta - s0.theta < -Math.PI) s1.theta += 2 * Math.PI;
    fly = { a: ctl.target.clone(), b: c, s0, s1, ms: calm ? 1 : ms };
  }

  // id picking
  const pt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  function ids(x, y, w, h, pw, ph) { // region in css px rendered to pw x ph
    pt.setSize(pw, ph); cam.setViewOffset(W, H, x, y, w, h);
    if (mic) return micIds(pw, ph);
    marks.visible = false; const vis = [];
    for (const m of meshes) { vis.push(m.ghost.visible); m.ghost.visible = false; m.solid.material = M[m.side][2]; }
    const old = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(pt); renderer.clear(); renderer.render(scene, cam);
    const b = new Uint8Array(pw * ph * 4); renderer.readRenderTargetPixels(pt, 0, 0, pw, ph, b); renderer.setRenderTarget(null); renderer.setClearColor(0, old);
    meshes.forEach((m, i) => { m.ghost.visible = vis[i]; m.solid.material = M[m.side][0]; }); marks.visible = true; cam.clearViewOffset(); dirty = true;
    const o = new Int32Array(pw * ph); for (let i = 0; i < o.length; i++) o[i] = b[i * 4] + b[i * 4 + 1] * 256 - 1; return o; // rows bottom up, -1 = empty
  }
  function micIds(pw, ph) {
    for (const q of mic.meshes) { q.material = q.userData.id; q.visible = q.userData.o >= .5; } for (const f of mic.flows) f.visible = false;
    const old = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(pt); renderer.clear(); renderer.render(mic.sc, cam);
    const b = new Uint8Array(pw * ph * 4); renderer.readRenderTargetPixels(pt, 0, 0, pw, ph, b); renderer.setRenderTarget(null); renderer.setClearColor(0, old);
    for (const q of mic.meshes) { q.material = q.userData.m; q.visible = true; } for (const f of mic.flows) f.visible = true; cam.clearViewOffset(); dirty = true;
    return Int32Array.from({ length: pw * ph }, (_, i) => b[i * 4] - 1);
  }
  function pick(x, y) { // nearest structure within a fingertip
    const n = 25, a = ids(x - 12.5, y - 12.5, n, n, n, n); let best = -1, bd = 1e9;
    for (let i = 0; i < a.length; i++) if (a[i] >= 0) { const dx = i % n - 12, dy = (i / n | 0) - 12, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = a[i]; } }
    return bd <= 150 ? best : -1;
  }
  const project = p => { const v = new THREE.Vector3(...p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z]; };
  const view = () => ({ p: cam.position.toArray(), t: ctl.target.toArray() });
  const setView = v => { fly = null; cam.position.fromArray(v.p); ctl.target.fromArray(v.t); ctl.update(); draw(); };

  return { turn, fitMicro: () => mic?.fit(), set pad(f) { padFn = f; }, enterMicro, leaveMicro, glow, addLayer, setState, setMarks, flyTo, pick, ids, project, draw, render, view, setView, ctl, onMove, size,
    get w() { return W; }, get h() { return H; }, get dir() { return cam.position.clone().sub(ctl.target).normalize().toArray(); },
    pulse: ms => { if (!calm) pulseEnd = performance.now() + ms; draw(); },
    around, explode: x => { U.ex.value = x; draw(); },
    clip: (n, d) => { U.clipOn.value = n ? 1 : 0; if (n) U.clip.value.set(n[0], n[1], n[2], d); draw(); },
    stopFly: () => { fly = null; }, get flying() { return !!fly; } };
}
