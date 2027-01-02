// The microscopic level: small teaching models built in code from simple shapes.
// They are illustrations of arrangement, not scans, and are not to scale with one another.
import * as THREE from './lib/three.module.min.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

const v = (x, y, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * rnd();
const strip = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };
const merge = a => mergeGeometries(a.flat(9).map(strip));
const at = (g, x, y, z, r, s) => { if (s) g.scale(...(Array.isArray(s) ? s : [s, s, s])); if (r) { g.rotateX(r[0]); g.rotateY(r[1]); g.rotateZ(r[2]); } return g.translate(x, y, z); };
const curve = p => new THREE.CatmullRomCurve3(p.map(q => Array.isArray(q) ? v(...q) : q));
const tube = (p, r = .03, n = 40, k = 10) => new THREE.TubeGeometry(p.getPoint ? p : curve(p), n, r, k);
const taper = (p, a, b, n = 24, k = 9) => { const c = p.getPoint ? p : curve(p), g = new THREE.TubeGeometry(c, n, 1, k), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = (i / (k + 1) | 0) / n, m = c.getPointAt(Math.min(1, t)), r = a + (b - a) * t; q.setXYZ(i, m.x + (q.getX(i) - m.x) * r, m.y + (q.getY(i) - m.y) * r, m.z + (q.getZ(i) - m.z) * r); } return g; };
const ball = (x, y, z, r, d = 3) => at(new THREE.IcosahedronGeometry(1, d), x, y, z, null, Array.isArray(r) ? r : [r, r, r]);
const blob = (x, y, z, r, a = .12, f = 3, d = 5) => { const g = mergeV(new THREE.IcosahedronGeometry(1, d)), q = g.attributes.position, o = rr(0, 9), s = Array.isArray(r) ? r : [r, r, r]; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), m = 1 + a * (Math.sin(X * f + o) * Math.cos(Y * f * 1.1 + o) + Math.sin(Z * f * .9 + X * 2 + o) * .6); q.setXYZ(i, X * m * s[0] + x, Y * m * s[1] + y, Z * m * s[2] + z); } g.computeVertexNormals(); return g; };
const mergeV = g => { const q = g.attributes.position, m = new Map(), p = [], ix = []; for (let i = 0; i < q.count; i++) { const k = [q.getX(i), q.getY(i), q.getZ(i)].map(x => Math.round(x * 1e4)).join(); let j = m.get(k); if (j === undefined) { j = p.length / 3; m.set(k, j); p.push(q.getX(i), q.getY(i), q.getZ(i)); } ix.push(j); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(ix); o.computeVertexNormals(); return o; };
const cut = (g, keep) => { g = g.index ? g.toNonIndexed() : g; const q = g.attributes.position, n = g.attributes.normal, P = [], N = []; for (let i = 0; i < q.count; i += 3) { const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3; if (keep(x, y, z)) for (let j = 0; j < 3; j++) { P.push(q.getX(i + j), q.getY(i + j), q.getZ(i + j)); N.push(n.getX(i + j), n.getY(i + j), n.getZ(i + j)); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o; };
const cyl = (x, y, z, r, h, k = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, k).translate(x, y, z);
const box = (x, y, z, a, b, c) => new THREE.BoxGeometry(a, b, c).translate(x, y, z);
const shell = (ro, h, a0 = 0, a1 = PI * 2, y = 0, ri) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, a0, a1, false); if (ri != null) { if (a1 - a0 > 6.2) { const q = new THREE.Path(); q.absarc(0, 0, ri, 0, PI * 2, true); s.holes.push(q); } else s.absarc(0, 0, ri, a1, a0, true); } const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-PI / 2); return g.translate(0, y, 0); }; // ring or wedge, axis y
const rbc = (s = 1) => { const p = []; for (let i = 0; i <= 12; i++) { const r = i / 12; p.push(new THREE.Vector2(r, .5 * Math.sqrt(Math.max(0, 1 - r * r)) * (.207 + 2.003 * r * r - 1.123 * r ** 4) * 1.3)); } const t = p.map(q => new THREE.Vector2(q.x, -q.y)); return new THREE.LatheGeometry([...t, ...p.reverse()], 20).scale(s, s, s); };
const fib = (n, f) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), t = i * 2.39996; return f(r * Math.cos(t), y, r * Math.sin(t), i); });
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const net = (pts, r, max) => { const o = []; pts.forEach((p, i) => pts.map((q, j) => [p.distanceTo(q), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([d, j]) => { if (j > i && d < max) o.push(tube([p, p.clone().lerp(pts[j], .5).multiplyScalar(1.01), pts[j]], r, 6, 6)); })); return o; };
const RBC = '#c9302a', ART = '#d8392e', VEI = '#4a6fc0', NER = '#edc53a', NUC = '#6b4a8c';

// p: [name, color, words, build, options]. flow: cells or molecules that move along a path.
export const MICRO = [
{ id: 'alveoli', t: 'Alveoli and bronchioles', y: ['respiratory'], on: /lung|bronch|air sacs|pleura/i, size: 'About 2 mm across', v: [.15, .05, 1],
  w: 'The very end of the airway. The last tiny air tubes open into clusters of air sacs, like grapes on a stem, wrapped in a net of tiny blood vessels. One cluster is cut open.',
  d: 'Each lung holds on the order of 200 to 300 million alveoli, giving a combined gas exchange surface of roughly 70 square meters or more in adults. Conducting airways end at the terminal bronchiole; the respiratory zone starts where alveoli first bud from the wall.',
  make() { const C = [[-.95, -.55, 0], [.05, -1.05, .1], [1, -.45, 0]], sac = (c, n, R, r) => fib(n, (x, y, z) => [c[0] + x * R, c[1] + y * R, c[2] + z * R, r]); this.C = C;
    const top = [[0, 1.9, 0], [.03, 1.45, .02], [0, 1.02, 0]];
    return [
    ['Terminal bronchiole', '#e6c3a8', 'The last part of the airway that only carries air. It has no cartilage, so it can narrow. Its lining includes club cells, which protect the surface.', () => taper(top, .2, .16)],
    ['Smooth muscle', '#b5473f', 'Bands of muscle that wrap the small airways. They tighten in asthma, and reliever inhalers relax them.', () => range(6, i => tube(range(13, k => { const a = k / 12 * PI * 2; return [Math.cos(a) * .2 + .01, 1.78 - i * .12 + Math.sin(a) * .04, Math.sin(a) * .2]; }), .024, 30, 6))],
    ['Respiratory bronchiole', '#e9b7a0', 'The first airway with air sacs budding straight from its wall, so gas exchange starts here.', () => [taper([[0, 1.04, 0], [-.3, .6, 0], [-.55, .2, 0]], .15, .12), taper([[0, 1.04, 0], [.05, .5, .05], [.05, 0, .08]], .15, .12), taper([[0, 1.04, 0], [.35, .65, 0], [.6, .3, 0]], .15, .12), ball(-.33, .72, .12, .09), ball(.42, .72, .12, .09), ball(.16, .4, .13, .09)]],
    ['Alveolar duct', '#eda99a', 'A short passage whose walls are made almost entirely of alveoli opening. It leads into the sacs.', () => [taper([[-.55, .2, 0], [-.75, -.1, 0], [-.9, -.3, 0]], .13, .16), taper([[.05, 0, .08], [.05, -.35, .1], [.05, -.7, .1]], .13, .16), taper([[.6, .3, 0], [.82, .05, 0], [.95, -.1, 0]], .13, .16)]],
    ['Alveoli', '#f2a29b', 'The air sacs. Oxygen crosses their very thin walls into the blood and carbon dioxide crosses out to be breathed away. Each is about 0.2 mm wide.', () => [...sac(C[0], 34, .4, .16), ...sac(C[2], 34, .4, .16)].map(q => ball(...q, 3))],
    ['Alveolar sac, cut open', '#f7c0b6', 'Inside a cluster: several alveoli share one central space, the way rooms open off a hallway.', () => sac(C[1], 40, .42, .17).map(q => cut(ball(...q, 4), (x, y, z) => { const d = Math.hypot(x - C[1][0], y - C[1][1], z - C[1][2]); return d > .37 && z < C[1][2] + .02; }))],
    ['Pulmonary arteriole', '#4f78cc', 'Brings dark, oxygen-poor blood from the right side of the heart. This is one of the few arteries that carries oxygen-poor blood.', () => [taper([[-.42, 1.9, .1], [-.5, 1.1, .2], [-.85, .4, .25], [-1.1, -.05, .3]], .075, .035), taper([[-.5, 1.1, .2], [-.1, .5, .32], [.35, .1, .3], [.75, .05, .3]], .05, .03)]],
    ['Pulmonary venule', '#d8392e', 'Carries bright, oxygen-rich blood back to the left side of the heart.', () => [taper([[.5, 1.9, -.1], [.75, 1.1, .05], [1.25, .4, .15], [1.4, -.05, .2]], .08, .035), taper([[.75, 1.1, .05], [.3, .55, -.25], [-.35, .1, -.35], [-.65, -.1, -.3]], .05, .03)]],
    ['Capillary network', '#a04a7c', 'A mesh of vessels so narrow that red cells pass in single file. It covers most of the alveolar surface.', () => [0, 2].map(i => net(fib(90, (x, y, z) => v(x, y, z)), .013, .5).map(g => { const q = g.attributes.position; return g.scale(.545, .545, .545).translate(...C[i]); }))],
    ['Elastic fibers', '#f3e3a1', 'Stretchy fibers around the sacs. They help the lung spring back when you breathe out. Emphysema destroys them along with the walls.', () => [0, 2].map(i => range(4, k => tube(range(17, j => { const a = j / 16 * PI * 2, t = k * .8 + .3; return [C[i][0] + Math.cos(a) * .58, C[i][1] + Math.sin(a) * .58 * Math.cos(t), C[i][2] + Math.sin(a) * .58 * Math.sin(t)]; }), .008, 50, 5)))],
  ]; },
  flow: [{ p: [[-.42, 1.9, .2], [-.5, 1.1, .29], [-.85, .4, .33], [-1.1, -.05, .36]], n: 7, r: .035, c: '#7f3a63' }, { p: [[1.4, -.05, .28], [1.25, .4, .23], [.75, 1.1, .14], [.5, 1.9, 0]], n: 7, r: .035, c: '#ff4a3f' }] },

{ id: 'gas', t: 'Inside one alveolus', y: ['respiratory'], on: /lung|bronch|air sacs/i, size: 'About 0.2 mm across', v: [0, .25, 1],
  w: 'One air sac cut open, with a capillary against its wall. Watch oxygen (light blue) move into the blood and carbon dioxide (gray) move out.',
  d: 'The barrier is type I cell, fused basement membrane and capillary endothelium, about 0.5 micrometers in total. Gas moves by diffusion, so thickening (fibrosis, edema) or lost surface (emphysema) impairs oxygen transfer first.',
  make() { const bowl = (r, lo = -9) => cut(new THREE.SphereGeometry(r, 72, 48), (x, y, z) => z < .12 && y < .86 && y > lo); return [
    ['Type I cells', '#f4b3a8', 'Very thin, flat cells that cover about 95 percent of the surface. Gas passes straight through them.', () => bowl(1)],
    ['Type II cells', '#e07b62', 'Rounded cells that make surfactant and act as repair cells, replacing damaged type I cells.', () => [[-.72, -.35, -.5], [.55, -.62, -.45], [.1, .3, -.9], [-.5, .5, -.62], [.78, .2, -.5]].map(q => blob(...q, .13, .08))],
    ['Surfactant layer', '#9be0ee', 'A slippery film that keeps the sacs from collapsing when you breathe out. Babies born very early may not have enough.', () => bowl(.93), { o: .22 }],
    ['Alveolar macrophage', '#c9c46a', 'A cleaning cell that roams the surface and swallows dust, smoke particles and germs.', () => [blob(-.15, -.68, -.1, [.17, .12, .15], .25, 4), ...range(5, i => taper([[-.15, -.7, -.1], [-.15 + Math.cos(i * 1.25) * .18, -.74, -.1 + Math.sin(i * 1.25) * .16], [-.15 + Math.cos(i * 1.25) * .3, -.78, -.1 + Math.sin(i * 1.25) * .22]], .04, .012, 8, 6))]],
    ['Basement membrane', '#f0dfae', 'A thin shared sheet between the air sac and the capillary. Sharing one sheet keeps the distance short.', () => cut(new THREE.SphereGeometry(1.035, 72, 48), (x, y, z) => z < .12 && y < .2), { o: .55 }],
    ['Capillary', '#c4546a', 'A tiny blood vessel pressed against the sac. It is shown cut so you can see the cells inside.', () => cut(new THREE.TorusGeometry(1.24, .19, 24, 90), (x, y, z) => y < .35 && z < .06)],
    ['Alveolar pore', '#7a3f3a', 'A small opening (pore of Kohn) between neighboring sacs that lets air even out.', () => [at(new THREE.TorusGeometry(.07, .022, 10, 24), .42, .1, -.9, [0, -.45, 0]), at(new THREE.TorusGeometry(.06, .02, 10, 24), -.3, -.1, -.95, [0, .3, 0])]],
    ['Red blood cells', RBC, 'They line up in single file and pick up oxygen in well under a second.', () => range(9, i => { const a = PI * (1.04 + i * .115); return at(rbc(.13), Math.cos(a) * 1.24, Math.sin(a) * 1.24, .02, [0, 0, a + .3]); })],
  ]; },
  flow: [...[-.6, -.2, .25, .6].map(x => ({ p: [[x * .4, .1, .1], [x * .9, -.55 + Math.abs(x) * .3, .1], [x * 1.25, -Math.sqrt(1.5 - x * x * 1.5), .1]], n: 5, r: .03, c: '#8fdcff', s: .8 })), ...[-.4, .05, .45].map(x => ({ p: [[x * 1.25, -Math.sqrt(1.5 - x * x * 1.5), .16], [x * .8, -.5, .16], [x * .3, .7, .16]], n: 4, r: .03, c: '#a7b0b0', s: .7 }))] },

{ id: 'neuron', t: 'Nerve cell (neuron)', y: ['nervous'], on: /nerve|gyrus|brain|cord|ganglion|plexus|matter|nucleus/i, size: 'Cell body about 0.02 to 0.1 mm; the axon can reach a meter', v: [.1, .15, 1],
  w: 'The cell that carries messages. Signals arrive on the branches at the left and race down the long fiber to the next cell. The yellow dots show the signal.',
  d: 'Action potentials start at the initial segment and regenerate at the nodes of Ranvier, where voltage-gated sodium channels cluster. Saltatory conduction reaches over 100 m per second in the largest fibers.',
  make() { const S = [-1.35, 0, 0], br = []; seed = 11; for (let i = 0; i < 9; i++) { const a = PI * .38 + i * PI * 1.24 / 8, z = rr(-.5, .5), d = v(Math.cos(a), Math.sin(a), z).normalize(), p = v(...S), e = p.clone().addScaledVector(d, rr(.5, .7)); br.push(taper([p, p.clone().lerp(e, .5).add(v(0, rr(-.05, .05), 0)), e], .075, .03)); for (const s of [-.45, .1, .55]) { const q = e.clone().add(v(Math.cos(a + s), Math.sin(a + s), z + rr(-.4, .4)).multiplyScalar(rr(.25, .42))); br.push(taper([e, e.clone().lerp(q, .5).add(v(rr(-.04, .04), rr(-.04, .04), 0)), q], .03, .008, 10, 6)); } } const ax = curve([[-1.2, -.02, 0], [-.7, -.06, 0], [0, .05, 0], [.8, -.05, 0], [1.5, 0, 0]]); this.ax = ax; const en = ax.getPoint(1), T = range(6, i => en.clone().add(v(rr(.28, .42), -.45 + i * .18, rr(-.2, .2)))); return [
    ['Cell body (soma)', '#f0c56b', 'The control center of the cell. It adds up incoming signals and makes the proteins the cell needs.', () => cut(blob(...S, [.27, .25, .25], .08, 2), (x, y, z) => z < .1)],
    ['Nucleus', NUC, 'Holds the DNA. Neurons typically have a large pale nucleus with one clear nucleolus.', () => [ball(S[0], 0, .05, .1), ball(S[0] + .02, .02, .14, .032)]],
    ['Dendrites', '#e8b04a', 'Branches that receive messages from other nerve cells, often thousands of them.', () => br],
    ['Axon hillock', '#ff9b52', 'Where the fiber leaves the cell body. Just beyond it the cell decides whether to fire.', () => taper([[-1.15, -.01, 0], [-1.05, -.02, 0], [-.93, -.04, 0]], .13, .055)],
    ['Axon', '#f6dd94', 'The long fiber that carries the signal away. Bundles of axons make up a nerve.', () => tube(ax, .042, 90)],
    ['Myelin sheath', '#dfeaf0', 'Fatty wrapping that makes signals travel much faster. In multiple sclerosis the immune system damages it in the brain and spinal cord.', () => range(5, i => { const a = .15 + i * .165; return [tube(curve(range(7, k => ax.getPoint(a + k / 6 * .14))), .1, 20, 18), ball(...ax.getPoint(a + .002).toArray(), [.03, .1, .1]), ball(...ax.getPoint(a + .138).toArray(), [.03, .1, .1])]; })],
    ['Nodes of Ranvier', '#ff6f59', 'Small gaps in the wrapping. The signal jumps from gap to gap.', () => range(6, i => at(new THREE.TorusGeometry(.05, .014, 10, 24), ...ax.getPoint(.1425 + i * .165).toArray(), [0, PI / 2, 0]))],
    ['Myelin-making cell', '#8fb7c9', 'A Schwann cell in the body\'s nerves. In the brain and spinal cord oligodendrocytes do this job.', () => range(5, i => { const p = ax.getPoint(.22 + i * .165); return ball(p.x, p.y + .105, .03, [.055, .025, .04]); })],
    ['Axon terminals', '#f09a3e', 'The endings that pass the message on to a muscle, gland or another nerve cell.', () => T.map(q => [taper([en, en.clone().lerp(q, .5).add(v(0, .03, 0)), q], .032, .012, 12, 7), ball(...q.toArray(), .055)])],
  ]; }, flow: [{ p: [[-1.2, -.02, .11], [-.7, -.06, .11], [0, .05, .11], [.8, -.05, .11], [1.5, 0, .11]], n: 3, r: .045, c: '#fff27a', s: 2.2 }] },

{ id: 'synapse', t: 'Synapse', y: ['nervous'], on: /nerve|gyrus|brain|cord|plexus/i, size: 'Gap of about 20 nanometers', v: [.15, .05, 1],
  w: 'Where one nerve cell talks to the next. The signal releases chemicals (green) that cross a tiny gap and land on the other side. Many medicines work here.',
  d: 'Calcium entry through voltage-gated channels triggers SNARE-dependent vesicle fusion. Transmitter is cleared by reuptake, enzymes or diffusion. SSRIs block serotonin reuptake; botulinum toxin cleaves SNARE proteins.',
  make() { const R = range(7, i => -.66 + i * .22); seed = 5; return [
    ['Presynaptic terminal', '#f0b95a', 'The swollen end of the sending nerve cell, cut open here.', () => cut(new THREE.LatheGeometry([[0, .12], [.5, .12], [.8, .2], [.92, .5], [.82, .85], [.45, 1.12], [.2, 1.3], [.17, 1.9]].map(p => new THREE.Vector2(...p)), 64), (x, y, z) => z < .18)],
    ['Synaptic vesicles', '#8fd16a', 'Bubbles packed with messenger chemicals, waiting to be released.', () => range(34, () => { const a = rr(0, 6.28), r = rr(.05, .62); return ball(Math.cos(a) * r, rr(.24, .8), Math.sin(a) * r * .8 - .1, .062, 2); })],
    ['Mitochondrion', '#d9694e', 'Supplies the energy for all this activity.', () => at(new THREE.CapsuleGeometry(.1, .28, 8, 18), .3, .98, -.02, [0, 0, .5])],
    ['Calcium channels', '#5aa9e0', 'Gates that open when the signal arrives. Calcium rushing in makes the vesicles release.', () => [-.78, .78].map(x => cyl(x, .2, .08, .045, .16, 16))],
    ['Reuptake pumps', '#b58be0', 'They pull used messenger back in. Many antidepressants work by slowing them.', () => [-.9, .9].map(x => [cyl(x, .42, .1, .05, .14, 14), ball(x, .5, .1, .06, 2)])],
    ['Synaptic cleft', '#bfe9ff', 'The gap between the two cells.', () => cyl(0, 0, 0, .95, .2, 48), { o: .14 }],
    ['Receptors', '#e0567e', 'Docking sites on the receiving cell. When messenger lands, they pass the signal on.', () => R.map(x => [cyl(x, -.16, .1, .045, .2, 14), at(new THREE.TorusGeometry(.055, .022, 8, 18), x, -.06, .1, [PI / 2, 0, 0])])],
    ['Postsynaptic cell', '#e3a24a', 'The receiving cell. It adds up many such signals to decide whether to fire.', () => cut(new THREE.LatheGeometry([[0, -.16], [.95, -.14], [1.1, -.26], [.9, -.55], [.45, -.72], [.3, -1.2], [0, -1.2]].map(p => new THREE.Vector2(...p)), 64), (x, y, z) => z < .2)],
  ]; }, flow: range(7, i => ({ p: [[-.66 + i * .22 + .03, .14, .14], [-.66 + i * .22 - .02, .04, .17], [-.66 + i * .22, -.05, .16]], n: 2, r: .022, c: '#b6ff7a', s: .9 })) },

{ id: 'muscle', t: 'Skeletal muscle', y: ['muscular'], on: /muscle|biceps|triceps|gastroc|flexor|extensor|adductor|abductor|levator|vastus|diaphragm/i, L: 'muscle', size: 'One fiber is about 0.05 to 0.1 mm thick', v: [.9, .35, .75],
  w: 'A muscle is bundles inside bundles. Each bundle holds long fibers, and each fiber is packed with fine threads that shorten.',
  d: 'Fibers are multinucleate with peripheral nuclei. T-tubules and the sarcoplasmic reticulum form triads at the A-I junctions, coupling excitation to calcium release through ryanodine receptors.',
  make() { const hex = (R, s) => { const o = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = (i + j / 2) * s, y = j * s * .866; if (Math.hypot(x, y) < R) o.push([x, y]); } return o; }, rod = (x, y, r, l, x0 = -1, k = 20) => new THREE.CylinderGeometry(r, r, l, k).rotateZ(PI / 2).translate(x0 + l / 2, y, x), F = hex(.2, .125), B = [[0, .42], [.42, .08], [-.42, .08], [.26, -.4], [-.26, -.4]]; return [
    ['Epimysium', '#e6ddc8', 'The tough outer wrapping of the whole muscle. It runs on into the tendon.', () => [cut(new THREE.CylinderGeometry(.84, .84, 1.1, 64, 1, true).rotateZ(PI / 2).translate(-.45, 0, 0), () => true)], { o: .5 }],
    ['Perimysium', '#d8b8a0', 'Wrapping around each bundle. Vessels and nerves travel in it.', () => B.map(([z, y]) => new THREE.CylinderGeometry(.225, .225, 1.3, 36, 1, true).rotateZ(PI / 2).translate(-.35, y, z)), { o: .6 }],
    ['Muscle fibers', '#b9403a', 'Single muscle cells. They can run many centimeters and contain many nuclei.', () => B.map(([z, y], i) => F.map(([a, b], k) => i === 0 && k === 3 ? [] : rod(z + a, y + b, .055, 1.5 + (k % 3) * .06)))],
    ['Nuclei', NUC, 'They sit at the edge of each fiber, just under its surface.', () => B.map(([z, y]) => F.filter((_, k) => k % 2).map(([a, b], k) => ball(-.1 + k * .17, y + b + .05, z + a, [.04, .012, .018], 2)))],
    ['Myofibrils', '#e06a5a', 'Threads running the length of the fiber. Their repeating units (sarcomeres) give muscle its stripes.', () => hex(.05, .026).map(([a, b]) => rod(0 + a, .42 + b, .0115, 2.15, -1, 8))],
    ['Sarcoplasmic reticulum', '#7cc4d8', 'A net around the threads that stores calcium. Releasing it starts contraction.', () => range(6, i => at(new THREE.TorusGeometry(.064, .008, 8, 26), .62 + i * .07, .42, 0, [0, PI / 2, 0]))],
    ['Capillaries', '#d8392e', 'Bring oxygen and fuel. Endurance training grows more of them.', () => [[.21, .25], [-.21, .25], [0, -.2]].map(([z, y]) => tube([[-1, y, z], [-.3, y + .03, z + .02], [.3, y - .02, z], [.75, y, z]], .022))],
    ['Motor nerve', NER, 'Tells the fiber to contract. It ends at the neuromuscular junction.', () => [taper([[-.95, .95, .4], [-.2, .9, .35], [.35, .62, .15], [.52, .5, .03]], .035, .015), ball(.53, .49, .03, [.05, .02, .04])]],
  ]; } },

{ id: 'sarcomere', t: 'Sarcomere, the engine of muscle', y: ['muscular'], on: /muscle|ventricle/i, L: 'muscle', size: 'About 2 micrometers long', v: [.25, .3, 1],
  w: 'The smallest working unit of muscle. Thick threads grab thin threads and pull them inward, so the whole unit gets shorter.',
  d: 'Calcium binds troponin C, shifting tropomyosin off the myosin binding sites on actin. In shortening, the I band and H zone narrow while the A band stays the same length.',
  make() { const pos = range(7, i => i ? [Math.cos(i * PI / 3) * .3, Math.sin(i * PI / 3) * .3] : [0, 0]), rod = (x, y, z, r, l) => new THREE.CylinderGeometry(r, r, l, 10).rotateZ(PI / 2).translate(x, y, z), thin = pos.flatMap(([a, b], i) => range(3, k => { const t = k * 2.094 + .52; return [a + Math.cos(t) * .173, b + Math.sin(t) * .173]; })); return [
    ['Z discs', '#6fa8d8', 'The end walls of the unit. The thin threads are anchored here.', () => [-1.35, 1.35].map(x => new THREE.CylinderGeometry(.56, .56, .05, 40).rotateZ(PI / 2).translate(x, 0, 0)), { o: .75 }],
    ['Actin (thin filaments)', '#f0a04b', 'Thin threads that slide past the thick ones.', () => thin.map(([y, z]) => [-1, 1].map(s => [rod(s * .86, y, z, .012, .98), ...range(11, i => ball(s * (.4 + i * .09), y + (i % 2 ? .012 : -.012), z, .019, 1))]))],
    ['Myosin (thick filaments)', '#c2403b', 'Thick threads with moving heads. Each head uses ATP to grab and pull.', () => pos.map(([y, z]) => [rod(0, y, z, .034, 1.7)])],
    ['Myosin heads', '#ff7a66', 'Tiny arms that ratchet along the thin thread. After death ATP runs out and the heads stay locked, which is rigor mortis.', () => pos.map(([y, z]) => range(14, i => { const s = i < 7 ? -1 : 1, x = s * (.2 + (i % 7) * .1), a = i * 1.05; return [taper([[x, y + Math.cos(a) * .03, z + Math.sin(a) * .03], [x + s * .03, y + Math.cos(a) * .07, z + Math.sin(a) * .07], [x + s * .05, y + Math.cos(a) * .1, z + Math.sin(a) * .1]], .01, .01, 5, 5), ball(x + s * .055, y + Math.cos(a) * .115, z + Math.sin(a) * .115, .026, 1)]; }))],
    ['M line', '#8d6fc0', 'The middle, where thick threads are held together.', () => pos.map(([y, z]) => at(new THREE.TorusGeometry(.055, .02, 8, 20), 0, y, z, [0, PI / 2, 0]))],
    ['Titin', '#9fdc8c', 'A giant spring-like protein. It keeps the unit centered and gives resting muscle its stretch.', () => pos.map(([y, z]) => [-1, 1].map(s => tube(range(25, i => [s * (.85 + i / 24 * .48), y + Math.cos(i * 1.6) * .022, z + Math.sin(i * 1.6) * .022]), .007, 90, 5)))],
  ]; } },

{ id: 'bone', t: 'Inside bone', y: ['skeletal'], L: 'bone', not: /cartilage|canine|incisor|molar/i, size: 'One osteon is about 0.2 mm wide', v: [1, .55, .6],
  w: 'Hard outer bone is built from rings, like tree trunks packed together, each around a tiny blood vessel. Inside is spongy bone filled with marrow.',
  d: 'Osteocytes communicate through canaliculi and direct remodeling. Osteoclasts resorb and osteoblasts form bone, coupled by RANKL and osteoprotegerin. Cortical bone is about 80 percent of skeletal mass.',
  make() { seed = 9; const O = [[-.62, .28], [-.08, .42], [.48, .3], [-.36, -.12], [.2, -.06]], tp = [.55, .2, .42, .62, .9]; const sp = range(40, () => v(rr(-.85, .85), rr(-.72, .3), rr(-.98, -.42))); return [
    ['Osteons', '#eadcbb', 'Columns of bone laid down in rings. They line up with the forces on the bone.', () => O.map(([x, z], i) => range(4, k => shell(.255 - k * .05, .95 + tp[i] * .5 + k * .05, 0, PI * 2, -.75, .207 - k * .05).translate(x, 0, z)))],
    ['Interstitial bone', '#d9c79f', 'Remains of older rings that fill the spaces between the newer ones.', () => box(-.05, -.2, .14, 1.65, 1.08, 1.1), { o: .5 }],
    ['Central canals', '#d8392e', 'The Haversian canal in each column, carrying a small artery, vein and nerve.', () => O.map(([x, z], i) => [cyl(x - .014, .05 + tp[i] * .3, z, .016, 1.75, 10)])],
    ['Canal veins and nerves', '#4a6fc0', 'The vein and nerve that share the canal with the artery.', () => O.map(([x, z], i) => cyl(x + .018, .05 + tp[i] * .3, z, .016, 1.75, 10))],
    ['Perforating canals', '#e2695c', 'Sideways channels (Volkmann canals) that link the central canals to the surface.', () => [[[-.62, -.1, .28], [-.35, -.06, .36], [-.08, -.1, .42]], [[-.08, .1, .42], [.2, .14, .38], [.48, .1, .3]], [[.48, -.3, .3], [.7, -.28, .5], [.9, -.3, .62]]].map(p => tube(p, .016))],
    ['Osteocytes', '#8a5a9e', 'Living bone cells sealed in tiny pockets. They sense strain and order repairs.', () => O.map(([x, z], i) => range(16, k => { const a = k * 2.4, r = .08 + (k % 3) * .05; return [ball(x + Math.cos(a) * r, -.75 + .96 + tp[i] * .5 + .15 - (k % 3) * .05, z + Math.sin(a) * r, [.018, .01, .012], 1), ...range(4, j => tube([[x + Math.cos(a) * r, -.75 + .965 + tp[i] * .5 + .15 - (k % 3) * .05, z + Math.sin(a) * r], [x + Math.cos(a + j * .12 - .2) * (r + (j % 2 ? .035 : -.03)), -.75 + .97 + tp[i] * .5 + .15 - (k % 3) * .05, z + Math.sin(a + j * .12 - .2) * (r + (j % 2 ? .035 : -.03))]], .002, 2, 4))]; }))],
    ['Periosteum', '#d98f7a', 'A thin skin over the bone, rich in nerves. It is why a knock on the shin hurts so much, and it helps breaks heal.', () => box(-.05, -.2, .71, 1.7, 1.1, .03), { o: .8 }],
    ['Spongy bone', '#f0e4c6', 'A light lattice of struts that resists force from many directions. Osteoporosis thins it first.', () => [net(sp, .042, .55), sp.map(p => ball(p.x, p.y, p.z, .055, 1))]],
    ['Bone marrow', '#b8434a', 'Fills the gaps. Red marrow makes blood cells.', () => range(30, () => blob(rr(-.8, .8), rr(-.68, .2), rr(-.95, -.45), rr(.07, .12), .15, 4, 2)), { o: .8 }],
  ]; } },

{ id: 'skin', t: 'Skin, hair and glands', y: ['skin'], L: 'skin', size: 'About 2 to 4 mm deep', v: [.5, .3, 1],
  w: 'A block of skin. The thin top layer is a waterproof shield. Below are hair roots, sweat glands, nerves and blood vessels, sitting on a cushion of fat.',
  d: 'Epidermis: stratum basale, spinosum, granulosum, lucidum (thick skin only) and corneum. Burns are graded by depth: superficial, partial thickness into dermis, and full thickness through it.',
  make() { seed = 21; const wav = (y, a, t) => { const g = new THREE.BoxGeometry(2, t, 1, 60, 1, 30), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const top = q.getY(i) > 0; q.setY(i, q.getY(i) + y + (top ? a[0] : a[1]) * (Math.sin(q.getX(i) * 13) * .6 + Math.cos(q.getZ(i) * 12) * .6)); } g.computeVertexNormals(); return g; }, h = curve([[-.5, -.38, .38], [-.44, .1, .4], [-.34, .6, .42], [-.2, 1.1, .44]]); return [
    ['Dead outer layer (stratum corneum)', '#f3dcc4', 'Flat, dead cells packed with keratin. They flake off all the time and are replaced from below.', () => wav(.64, [.012, .012], .06)],
    ['Epidermis', '#dba07e', 'Living layers that push new cells upward, taking about a month to reach the top. It has no blood vessels.', () => wav(.54, [.012, .05], .13)],
    ['Pigment cells (melanocytes)', '#5a3a2a', 'They make melanin, which gives skin its color and protects DNA from sunlight. Melanoma starts in these cells.', () => range(9, i => { const x = -.9 + i * .22; return [ball(x, .47, .5, .022, 1), ...range(4, k => taper([[x, .47, .5], [x + (k - 1.5) * .03, .52, .505], [x + (k - 1.5) * .045, .57, .505]], .008, .003, 5, 5))]; })],
    ['Dermis', '#eab7a1', 'The strong middle layer. Collagen gives strength and elastin gives stretch.', () => wav(.06, [.05, .02], .84), { o: .42 }],
    ['Fat layer (hypodermis)', '#f2cf6a', 'Padding, insulation and stored energy. Insulin is injected here.', () => range(110, () => blob(rr(-.92, .92), rr(-.78, -.45), rr(-.44, .44), rr(.07, .1), .06, 2, 2))],
    ['Hair follicle', '#b9705c', 'The pocket a hair grows from.', () => [taper(curve([[-.5, -.38, .38], [-.44, .1, .4], [-.36, .52, .42]]), .1, .06), blob(-.5, -.42, .38, .12, .05)], { o: .75 }],
    ['Hair shaft', '#3a2620', 'Hardened dead cells. Only the root is alive, so cutting hair does not hurt.', () => taper(h, .03, .018, 40)],
    ['Oil gland (sebaceous)', '#f0e08a', 'Makes oil that keeps skin and hair soft. Acne begins when its opening is blocked.', () => [blob(-.24, .2, .4, .09, .15, 4, 3), blob(-.28, .1, .42, .07, .15, 4, 3), blob(-.18, .1, .4, .06, .15, 4, 3)]],
    ['Hair muscle (arrector pili)', '#b5382f', 'A tiny muscle that pulls the hair upright, causing goosebumps.', () => tube([[-.46, -.12, .38], [-.25, -.02, .36], [.02, .4, .36]], .028)],
    ['Sweat gland', '#7fc3d4', 'A coiled tube that releases sweat through a pore to cool you.', () => [tube(range(60, i => { const a = i * .75; return [.38 + Math.cos(a) * .11 * (1 + .3 * Math.sin(i * .5)), -.36 + Math.sin(i * .31) * .09, .36 + Math.sin(a) * .1]; }), .024, 240, 7), tube([[.4, -.25, .38], [.37, .05, .42], [.41, .35, .43], [.38, .5, .44], [.42, .6, .44], [.39, .68, .44]], .019)]],
    ['Touch sensors (Meissner)', '#8fe08a', 'Sense light touch. Fingertips have the most.', () => [.12, .72].map(x => range(5, i => ball(x, .38 + i * .016, .44, [.035, .012, .03], 1)))],
    ['Pressure sensors (Pacinian)', '#b9a6e0', 'Layered like an onion, deep in the skin. They sense pressure and vibration.', () => [cut(ball(.78, -.35, .36, [.13, .09, .09]), (x, y, z) => z < .4), cut(ball(.78, -.35, .36, [.09, .06, .06]), (x, y, z) => z < .4), ball(.78, -.35, .36, [.06, .02, .02])]],
    ['Arteries', ART, 'Bring blood. Widening them releases heat, which is why you flush.', () => [tube([[-.98, -.42, .46], [-.3, -.4, .47], [.3, -.44, .47], [.98, -.42, .46]], .03), ...[-.7, .05, .55].map(x => tube([[x, -.42, .46], [x + .04, 0, .46], [x, .34, .46], [x + .05, .41, .46], [x + .1, .34, .46]], .013))]],
    ['Veins', VEI, 'Carry blood away.', () => [tube([[-.98, -.5, .44], [-.3, -.48, .45], [.3, -.52, .45], [.98, -.5, .44]], .035), ...[-.6, .15, .65].map(x => tube([[x, .34, .46], [x + .02, 0, .45], [x, -.5, .44]], .014))]],
    ['Nerves', NER, 'Carry touch, pain, heat and cold to the brain.', () => [tube([[-.98, -.57, .4], [0, -.55, .42], [.98, -.57, .4]], .024), ...[.12, .72].map(x => tube([[x - .06, -.55, .42], [x, -.1, .44], [x, .38, .44]], .009)), tube([[.5, -.56, .42], [.6, -.42, .4], [.68, -.35, .37]], .012)]],
  ]; } },

{ id: 'nephron', t: 'Nephron, the kidney filter', y: ['urinary'], on: /kidney|renal|ureter/i, size: 'About a million in each kidney', v: [.1, .05, 1],
  w: 'Each kidney has around a million of these. Blood is filtered in a tiny knot of vessels, then the long tube takes back what the body needs. What is left is urine.',
  d: 'About 180 L is filtered a day and 99 percent of the water reabsorbed. Loop diuretics act on the thick ascending limb (NKCC2), thiazides on the distal tubule (NCC), and ADH on the collecting duct (AQP2).',
  make() { seed = 4; const G = [-.9, 1.05, 0], kn = fib(80, (x, y, z, i) => { const r = i % 2 ? .25 : .15; return [G[0] + x * r, G[1] + y * r, G[2] + z * r]; }); return [
    ['Afferent arteriole', ART, 'Brings blood in under high pressure.', () => taper([[-1.7, 1.55, 0], [-1.35, 1.4, .04], [-1.05, 1.26, .03]], .075, .055)],
    ['Efferent arteriole', '#b0475a', 'Takes blood out. It is narrower, which keeps filtering pressure up.', () => taper([[-.98, 1.28, -.05], [-1.1, 1.5, -.1], [-1.35, 1.72, -.12], [-1.7, 1.8, -.1]], .04, .045)],
    ['Glomerulus', '#e0453a', 'A knot of leaky capillaries that filters the blood. Diabetes and high blood pressure damage it.', () => tube(kn, .038, 420, 7)],
    ['Bowman capsule', '#f0d29a', 'A cup that catches the filtered fluid. It is cut open here.', () => cut(ball(...G, .36, 6), (x, y, z) => z < .1)],
    ['Juxtaglomerular cells', '#8d5fc0', 'Sense low blood pressure and release renin, which starts a chain that raises it.', () => range(6, i => ball(-1.1 + Math.cos(i * 1.05) * .07, 1.3, .03 + Math.sin(i * 1.05) * .07, .035, 2))],
    ['Proximal tubule', '#e8a34c', 'Takes back about two thirds of the salt and water, and normally all of the sugar.', () => tube([[-.58, .98, 0], [-.3, 1.15, .1], [-.05, .95, .15], [-.3, .78, .1], [-.55, .62, .02], [-.25, .5, -.1], [.02, .6, -.05], [-.05, .35, 0], [-.18, .1, 0]], .085, 120, 14)],
    ['Loop, thin descending limb', '#f2d17a', 'Lets water out, so the fluid gets saltier as it goes down.', () => tube([[-.18, .1, 0], [-.2, -.5, 0], [-.2, -1.2, 0], [-.13, -1.55, 0], [-.02, -1.6, 0]], .038, 60)],
    ['Loop, thick ascending limb', '#d98a3a', 'Pumps salt out but holds water in. Strong water pills such as furosemide work here.', () => tube([[-.02, -1.6, 0], [.08, -1.5, 0], [.12, -1.1, 0], [.12, -.4, 0], [.1, .3, .05], [-.1, .9, .22], [-.55, 1.3, .2], [-.85, 1.4, .1]], .062, 120, 12)],
    ['Macula densa', '#6fd0c0', 'A patch of cells that checks how salty the fluid is and adjusts filtering.', () => range(5, i => ball(-.9 - i * .035 + .06, 1.36, .13 + (i % 2) * .03, .032, 2))],
    ['Distal tubule', '#c9b458', 'Fine-tunes salt and calcium. Thiazide water pills work here.', () => tube([[-.85, 1.4, .1], [-.6, 1.62, .1], [-.2, 1.5, .1], [0, 1.68, .05], [.3, 1.45, 0], [.55, 1.35, 0]], .068, 90, 12)],
    ['Collecting duct', '#9fae4a', 'Gathers fluid from many nephrons. The hormone ADH decides how much water is taken back.', () => [taper([[.6, 1.85, 0], [.6, .8, 0], [.62, -.4, 0], [.62, -1.85, 0]], .1, .14, 40, 16), tube([[1.05, 1.1, 0], [.85, 1.2, 0], [.64, 1.05, 0]], .06)]],
    ['Peritubular capillaries', '#c4546a', 'Small vessels wrapped around the tubes that carry reclaimed water, salt and sugar back to the blood.', () => range(3, j => tube(range(26, i => [-.28 + Math.cos(i * .8 + j * 2) * .36, 1.1 - i * .034, Math.sin(i * .8 + j * 2) * .24]), .015, 150, 6))],
    ['Vasa recta', '#8d5aa8', 'Long straight vessels beside the loop that protect the salty zone deep in the kidney.', () => [tube([[-.36, .1, .05], [-.38, -.8, .08], [-.34, -1.6, .06], [-.05, -1.78, .05], [.26, -1.5, .06], [.28, -.6, .08], [.27, .1, .05]], .022, 90)]],
  ]; }, flow: [{ p: [[-.58, .98, .1], [-.3, 1.15, .2], [-.05, .95, .25], [-.3, .78, .2], [-.55, .62, .12], [-.25, .5, 0], [.02, .6, .05], [-.05, .35, .1], [-.18, .1, .06], [-.2, -1.2, .06], [-.02, -1.62, .06], [.12, -1.1, .08]], n: 10, r: .026, c: '#fff6c0' }] },

{ id: 'villus', t: 'Lining of the small intestine', y: ['digestive'], on: /jejunum|duodenum|ileum|colon|mesent/i, size: 'A villus is about 0.5 to 1 mm tall', v: [.35, .25, 1],
  w: 'The gut wall is covered in tiny fingers that hugely increase its surface. Food is absorbed here into blood and a lymph channel. The front finger is cut open.',
  d: 'Sugars and amino acids enter capillaries to the portal vein. Long-chain fats leave as chylomicrons in the lacteal. Celiac disease flattens villi and deepens crypts. Crypt stem cells renew the lining every 3 to 5 days.',
  make() { seed = 31; const pr = (r, h) => [[r * 1.15, 0], [r, .12], [r * .95, h * .5], [r, h * .8], [r * .8, h * .93], [r * .4, h], [0.001, h * 1.02]].map(p => new THREE.Vector2(...p)), L = (x, z, h, r = .2) => new THREE.LatheGeometry(new THREE.SplineCurve(pr(r, h)).getPoints(28), 32).translate(x, 0, z); return [
    ['Villi', '#e8948a', 'Finger-like folds. In celiac disease they flatten, so nutrients are not absorbed well.', () => [[-.72, .1, 1.2], [.72, .05, 1.15], [-.38, -.42, 1.3], [.36, -.42, 1.25], [-1, -.4, 1.1], [1, -.42, 1.2]].map(([x, z, h]) => L(x, z, h))],
    ['Absorbing cells (enterocytes)', '#f3b3a4', 'One layer of cells covers each finger. Each carries thousands of even smaller fingers called microvilli.', () => cut(L(0, .25, 1.35, .25), (x, y, z) => z < .27)],
    ['Goblet cells', '#8fd3c0', 'Release mucus that protects and lubricates the lining.', () => range(20, i => { const a = PI + (i % 5) / 4 * PI, y = .2 + Math.floor(i / 5) * .27; return ball(Math.cos(a) * .245, y, .25 + Math.sin(a) * .245, [.032, .045, .032], 2); })],
    ['Lacteal', '#f4e6a0', 'A lymph channel that carries away absorbed fat.', () => [taper([[0, -.38, .24], [0, .4, .24], [0, 1.08, .24]], .05, .042), ball(0, 1.08, .24, .043)]],
    ['Artery', ART, 'Brings oxygen-rich blood up the finger.', () => tube([[-.14, -.4, .25], [-.12, .3, .27], [-.13, .9, .27], [-.07, 1.16, .27]], .02)],
    ['Vein', VEI, 'Carries sugar and protein building blocks to the liver through the portal vein.', () => tube([[.14, -.4, .25], [.12, .3, .27], [.13, .9, .27], [.07, 1.16, .27]], .024)],
    ['Capillaries', '#a8508a', 'A net just under the surface that picks up nutrients.', () => range(6, i => tube([[-.13, .15 + i * .17, .27], [-.05, .2 + i * .17, .3], [.05, .14 + i * .17, .3], [.125, .18 + i * .17, .27]], .009, 16, 6))],
    ['Crypts', '#c9645c', 'Pits between the fingers. Stem cells here replace the whole lining every few days.', () => [-.36, .36, -.86, .86].map(x => [cut(cyl(x, -.16, .3, .09, .34, 24), (a, b, c) => c < .33), ball(x, -.33, .3, .09)])],
    ['Muscularis mucosae', '#a8433d', 'A thin muscle sheet that stirs the lining.', () => box(0, -.47, -.05, 2.5, .06, 1)],
    ['Submucosa', '#f0d4bb', 'Supporting layer with larger vessels, nerves and, in the duodenum, glands.', () => box(0, -.62, -.05, 2.5, .24, 1)],
    ['Circular muscle', '#b9443c', 'Squeezes the tube to mix and push food.', () => range(20, i => cyl(-1.19 + i * .125, -.85, -.05, .062, 1, 12).rotateX(0) && new THREE.CylinderGeometry(.064, .064, 1, 12).rotateX(PI / 2).translate(-1.19 + i * .125, -.81, -.05))],
    ['Nerve network', NER, 'The gut\'s own nervous system (myenteric plexus) between the muscle layers.', () => [tube([[-1.25, -.9, .46], [-.4, -.9, .47], [.4, -.9, .46], [1.25, -.9, .47]], .02), ...[-.8, -.1, .6].map(x => blob(x, -.9, .46, [.07, .03, .03], .1))]],
    ['Longitudinal muscle', '#a33a34', 'Shortens the tube in waves (peristalsis).', () => range(8, i => new THREE.CylinderGeometry(.064, .064, 2.5, 12).rotateZ(PI / 2).translate(0, -.99, -.5 + i * .128))],
    ['Serosa', '#e9dccb', 'The smooth, slippery outer coat.', () => box(0, -1.08, -.05, 2.5, .03, 1)],
  ]; } },

{ id: 'stomach', t: 'Stomach lining', y: ['digestive'], on: /stomach/i, size: 'About 1 mm deep', v: [.3, .25, 1],
  w: 'The stomach wall is full of tiny pits. Cells inside make acid, digestive juice and a thick layer of mucus that stops the stomach digesting itself.',
  d: 'Parietal cells secrete HCl through H+/K+ ATPase, the target of proton pump inhibitors, plus intrinsic factor for B12 absorption. Acid is driven by gastrin, histamine (H2) and acetylcholine. H. pylori and NSAIDs weaken the mucus barrier.',
  make() { const X = [-.66, 0, .66], ring = (x, y0, y1, n, k, r, s, f = () => true) => range(n, i => range(k, j => { const a = PI + j / (k - 1) * PI; return f(i, j) ? ball(x + Math.cos(a) * r, y0 + (y1 - y0) * i / (n - 1), .2 + Math.sin(a) * r, s, 2) : []; })); return [
    ['Mucus layer', '#a8e0d8', 'A thick gel that holds back the acid. Ulcers form when it breaks down.', () => box(0, 1.08, 0, 2.1, .12, .9), { o: .4 }],
    ['Surface mucous cells', '#f0b0a0', 'Cover the surface and make the protective mucus.', () => [-1, -.33, .33, 1].map((x, i) => blob(x, .95, -.05, [.24, .08, .45], .04)), {}],
    ['Gastric pits', '#e59a8b', 'Openings through which gland juices reach the stomach.', () => X.map(x => cut(taper([[x, 1, .2], [x, .8, .2], [x, .6, .2]], .17, .09, 12, 28), (a, b, c) => c < .22))],
    ['Neck mucous cells', '#9ed0b8', 'Make a thinner mucus, and include stem cells that renew the lining.', () => X.map(x => ring(x, .56, .4, 2, 6, .12, .05))],
    ['Parietal cells', '#e2574c', 'Make stomach acid and intrinsic factor, which you need to absorb vitamin B12. Acid-blocking medicines work here.', () => X.map(x => ring(x, .28, -.3, 6, 6, .13, .068, (i, j) => (i + j) % 2))],
    ['Chief cells', '#7f86cf', 'Release pepsinogen, which acid turns into pepsin to digest protein.', () => X.map(x => ring(x, .28, -.62, 9, 6, .13, .056, (i, j) => (i > 5) || (i + j) % 2 === 0))],
    ['Hormone cells (G cells)', '#f2cf55', 'Release gastrin, which tells the stomach to make more acid. They are mostly near the stomach outlet.', () => X.map(x => [ball(x - .1, -.7, .16, .045, 2), ball(x + .08, -.72, .14, .045, 2)])],
    ['Supporting tissue', '#f3d5c4', 'Holds the glands and carries vessels and nerves.', () => cut(box(0, .1, -.2, 2.1, 1.75, .55), () => true), { o: .55 }],
    ['Blood vessels', ART, 'Feed the lining and remove acid that leaks back.', () => [-.33, .33, .95].map(x => tube([[x, -.85, .12], [x + .03, -.2, .14], [x - .02, .5, .14], [x, .84, .1]], .018))],
    ['Muscle layers', '#a83e38', 'Three layers that churn food: oblique, circular and longitudinal.', () => range(3, i => box(0, -.9 - i * .11, -.1, 2.1, .09, .75))],
  ]; } },

{ id: 'liver', t: 'Liver lobule', y: ['digestive'], on: /liver|hepatic|portal/i, size: 'About 1 to 2 mm wide', grow: 1.25, v: [.1, 1, .8],
  w: 'The liver is made of about a million of these six-sided units. Blood flows in from the corners, past walls of liver cells, and drains into the vein in the middle. Bile flows the other way.',
  d: 'Zone 1 (periportal) gets the most oxygen. Zone 3 (around the central vein) has the most CYP450 and is first injured by ischemia and by paracetamol (acetaminophen) overdose. Scarring that links portal tracts is cirrhosis.',
  make() { seed = 14; const cor = range(6, i => [Math.cos(i * PI / 3), Math.sin(i * PI / 3)]), P = []; const plates = range(24, i => { const a = i * PI / 12, lim = .866 / Math.cos(((a % (PI / 3)) + PI / 3) % (PI / 3) - PI / 6) - .08; return range(Math.floor((lim - .2) / .092), k => { const r = .22 + k * .092; return r < .5 && i % 2 ? [] : at(new THREE.BoxGeometry(.08, .3, .07).toNonIndexed(), Math.cos(a) * r, 0, -Math.sin(a) * r, [0, a, 0]); }); }); return [
    ['Liver cells (hepatocytes)', '#b0604a', 'They process nutrients and medicines, store sugar, and make bile, clotting factors and albumin.', () => plates],
    ['Central vein', VEI, 'Collects the cleaned blood and sends it toward the heart.', () => shell(.13, .62, 0, 6.2832, -.31, .1)],
    ['Sinusoids', '#d8707c', 'Wide, leaky channels between the walls of cells, so blood can touch them.', () => range(24, i => { const a = (i + .5) * PI / 12; return taper([[Math.cos(a) * .86, .05, -Math.sin(a) * .86], [Math.cos(a) * .5, .07, -Math.sin(a) * .5], [Math.cos(a) * .13, .05, -Math.sin(a) * .13]], .02, .024, 10, 7); })],
    ['Kupffer cells', '#e6d35a', 'Resident cleaning cells that remove bacteria and worn red cells.', () => range(16, i => { const a = (i * 1.5 + .5) * PI / 12, r = rr(.35, .8); return blob(Math.cos(a) * r, .11, -Math.sin(a) * r, [.035, .022, .035], .3, 4, 2); })],
    ['Bile canaliculi', '#6fae45', 'Tiny channels between liver cells carrying bile outward.', () => range(12, i => { const a = i * PI / 6; return tube([[Math.cos(a) * .25, .165, -Math.sin(a) * .25], [Math.cos(a) * .55, .17, -Math.sin(a) * .55], [Math.cos(a) * .84, .165, -Math.sin(a) * .84]], .01, 12, 6); })],
    ['Hepatic artery branch', ART, 'Brings oxygen-rich blood, about a quarter of the supply.', () => cor.map(([x, z]) => cyl(x + .07, 0, -z, .04, .7, 16))],
    ['Portal vein branch', '#7a5cc0', 'Brings nutrient-rich blood from the gut, about three quarters of the supply.', () => cor.map(([x, z]) => shell(.075, .7, 0, 6.2832, -.35, .058).translate(x - .045, 0, -z + .03))],
    ['Bile duct', '#4f8f3a', 'Carries bile toward the gallbladder and gut. Blocked flow causes yellow skin.', () => cor.map(([x, z]) => cyl(x + .03, 0, -z - .09, .035, .7, 16))],
  ]; }, flow: range(6, i => { const a = (i * 4 + .5) * PI / 12; return { p: [[Math.cos(a) * .92, .1, -Math.sin(a) * .92], [Math.cos(a) * .5, .12, -Math.sin(a) * .5], [Math.cos(a) * .1, .1, -Math.sin(a) * .1]], n: 4, r: .018, c: '#ff6a5e' }; }) },

{ id: 'pancreas', t: 'Pancreas: juice and insulin', y: ['digestive', 'endocrine'], on: /pancrea/i, size: 'An islet is about 0.1 to 0.2 mm', v: [.1, .1, 1],
  w: 'The pancreas does two jobs. Clusters around the edge make digestive juice. The island in the middle makes insulin, which controls blood sugar.',
  d: 'Islets are 1 to 2 percent of pancreatic mass. Glucose raises beta cell ATP, closes K-ATP channels (the sulfonylurea target), and the resulting calcium entry releases insulin. Type 1 diabetes destroys beta cells; type 2 combines insulin resistance with beta cell failure.',
  make() { seed = 8; const I = fib(110, (x, y, z, i) => [x * .42 * Math.cbrt(((i * 37) % 110 + 20) / 130), y * .42 * Math.cbrt(((i * 37) % 110 + 20) / 130), z * .42 * Math.cbrt(((i * 37) % 110 + 20) / 130), i]), cell = f => I.filter(q => f(q)).map(q => ball(q[0], q[1], q[2], .078, 2)), ty = i => i[3] % 10 < 6 ? 'b' : i[3] % 10 < 9 ? 'a' : 'd', A = [[-1, .55, 0], [-1.05, -.35, .1], [-.3, -.95, 0], [.55, -.9, .1], [1.1, -.25, 0], [.95, .65, .1], [.15, 1, 0]]; return [
    ['Beta cells', '#58b98a', 'Make insulin, which lowers blood sugar. Type 1 diabetes destroys them.', () => cell(q => ty(q) === 'b')],
    ['Alpha cells', '#e2665a', 'Make glucagon, which raises blood sugar when it drops.', () => cell(q => ty(q) === 'a')],
    ['Delta cells', '#8a7ae0', 'Make somatostatin, which calms the other two.', () => cell(q => ty(q) === 'd')],
    ['Islet capillaries', ART, 'A rich blood supply so hormones enter the blood at once.', () => net(fib(34, (x, y, z) => v(x * .47, y * .47, z * .47)), .016, .4)],
    ['Acinar cells', '#e8b27a', 'Arranged like berries. They make enzymes that digest fat, protein and starch.', () => A.map(c => fib(16, (x, y, z) => cut(ball(c[0] + x * .17, c[1] + y * .17, c[2] + z * .17, .105, 2), (a, b, d) => d < c[2] + .14)))],
    ['Enzyme granules', '#c9503c', 'Packets of inactive enzymes. They are meant to switch on only in the gut. In pancreatitis they switch on too early.', () => A.map(c => range(14, () => ball(c[0] + rr(-.11, .11), c[1] + rr(-.11, .11), c[2] + rr(.02, .16), .016, 1)))],
    ['Ducts', '#7fb7c9', 'Carry the juice, rich in bicarbonate, to the small intestine.', () => [tube([[-1, .55, .05], [-.72, .2, -.3], [-.6, -.4, -.45], [-.2, -.6, -.5], [.4, -.65, -.5], [.75, -.3, -.5], [1, .2, -.5], [1.6, .3, -.5]], .04), ...A.slice(1).map(c => tube([c, [c[0] * .8, c[1] * .8, -.3], [c[0] * .68, c[1] * .68, -.48]], .028))]],
  ]; } },

{ id: 'vessel', t: 'Artery, vein and capillary', y: ['cardiovascular', 'cardio'], on: /arter|vein|aorta|vena/i, size: 'Capillary about 0.008 mm wide', v: [.5, .4, 1],
  w: 'Arteries have thick, springy walls for high pressure. Veins are thinner and have one-way valves. Capillaries between them are one cell thick, so oxygen can pass out.',
  d: 'Atherosclerosis starts in the intima: LDL enters under injured endothelium, macrophages become foam cells, and smooth muscle forms a fibrous cap. Rupture of that cap triggers the clot in most heart attacks.',
  make() { const Y = (r, ri, h, x, y0 = -1) => shell(r, h, PI * .1, PI * 1.45, y0, ri).translate(x, 0, 0); return [
    ['Artery: outer coat (adventitia)', '#e5cdb0', 'Tough connective tissue that anchors the vessel.', () => Y(.5, .42, 1.3, -.85)],
    ['Artery: muscle layer (media)', '#b73c36', 'Thick ring of muscle and elastic tissue. It tightens or relaxes to control blood pressure.', () => Y(.41, .27, 1.55, -.85)],
    ['Artery: elastic membrane', '#f2dc8c', 'Lets the wall stretch with each beat and spring back.', () => Y(.265, .245, 1.7, -.85)],
    ['Artery: inner lining (intima)', '#f0a59c', 'A single smooth layer of cells. Damage here is where cholesterol plaque begins.', () => Y(.24, .215, 1.85, -.85)],
    ['Vein: outer coat', '#cfc2ad', 'The thickest layer in a vein.', () => Y(.5, .43, 1.3, .85)],
    ['Vein: thin muscle layer', '#a8565a', 'Much thinner than in an artery because pressure is low.', () => Y(.425, .385, 1.55, .85)],
    ['Vein: inner lining', '#8fa6d8', 'Smooth lining that also forms the valves.', () => Y(.38, .36, 1.75, .85)],
    ['Vein valve', '#dfe6f5', 'One-way flaps that stop blood falling back. When they fail, varicose veins form.', () => [[PI * .1, PI * .78], [PI * .78, PI * 1.45]].map(([a, b]) => { const n = 20, g = [], p = (i, j) => { const t = a + (b - a) * i / n, e = Math.sin(i / n * PI), r = .36 * (1 - j * .85 * e); return v(.85 + Math.cos(t) * r, -.25 + j * (.15 + .3 * e), -Math.sin(t) * r); }; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const q = [p(i, j / 6), p(i + 1, j / 6), p(i + 1, (j + 1) / 6), p(i, (j + 1) / 6)]; for (const k of [0, 1, 2, 0, 2, 3]) g.push(q[k].x, q[k].y, q[k].z); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); o.computeVertexNormals(); return o; })],
    ['Vessels of the vessel (vasa vasorum)', '#e0504a', 'Large vessels need their own tiny blood supply in the wall.', () => tube([[-1.33, -.9, .12], [-1.35, -.5, .16], [-1.3, -.1, .24], [-1.33, .25, .14]], .016)],
    ['Capillary', '#d98796', 'One cell thick. Oxygen, food and waste pass through its wall.', () => range(3, i => tube([[-.62, .55 + i * .16, .05], [-.25, .72 + i * .13, .1], [.2, .62 + i * .15, .08], [.6, .5 + i * .16, .05]], .045, 50, 12)), { o: .6 }],
  ]; }, flow: [{ p: [[-.85, -1, 0], [-.85, 0, 0], [-.85, .9, 0]], n: 9, r: .07, c: '#e2382e', s: 1.6 }, { p: [[.85, .8, 0], [.85, 0, 0], [.85, -1, 0]].reverse(), n: 7, r: .07, c: '#8a2f4f', s: .7 }, ...range(3, i => ({ p: [[-.62, .55 + i * .16, .05], [-.25, .72 + i * .13, .1], [.2, .62 + i * .15, .08], [.6, .5 + i * .16, .05]], n: 5, r: .032, c: '#d8342c', s: .6 }))] },

{ id: 'blood', t: 'Blood cells', y: ['cardiovascular', 'cardio', 'lymphatic'], on: /ventricle|atrium|aorta|spleen|arter|vein/i, size: 'A red cell is about 0.007 mm wide', v: [0, .1, 1],
  w: 'What is in a drop of blood: red cells carry oxygen, white cells fight infection, and platelets start clots. They float in a yellowish fluid called plasma.',
  d: 'Typical adult differential: neutrophils 40 to 70, lymphocytes 20 to 40, monocytes 2 to 8, eosinophils 1 to 4, basophils under 1 percent. Red cells last about 120 days and platelets 7 to 10. Lab ranges vary.',
  make() { seed = 77; const free = []; const put = (r) => { for (let k = 0; k < 400; k++) { const p = [rr(-1.35, 1.35), rr(-.95, .95), rr(-.7, .15)]; if (free.every(q => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] - q[2])) > r + q[3])) { free.push([...p, r]); return p; } } return [rr(-1.3, 1.3), rr(-.9, .9), -.9]; }, big = (x, y, r) => { free.push([x, y, .2, r]); return [x, y, .2]; }, half = (q, r, a = .03) => cut(blob(...q, r, a, 5, 5), (x, y, z) => z < q[2] + .1), ne = big(-.85, .45, .32), ly = big(-.05, .6, .24), mo = big(.85, .4, .36), eo = big(-.5, -.5, .32), ba = big(.6, -.55, .3), gr = (q, r, n, s) => range(n, () => { const a = rr(0, 6.28), d = rr(.03, r * .8); return ball(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, q[2] + .09, s, 1); }); return [
    ['Red blood cells', RBC, 'Dented discs packed with hemoglobin, which carries oxygen. Too few is anemia.', () => range(64, () => at(rbc(.15), ...put(.13), [rr(0, 3), rr(0, 3), rr(0, 3)]))],
    ['Platelets', '#e9d28a', 'Tiny fragments that plug a leak and start a clot.', () => range(26, () => blob(...put(.05), [.05, .022, .04], .25, 5, 2))],
    ['Neutrophil', '#d9c3e0', 'The most common white cell and first to reach a bacterial infection. Pus is mostly these.', () => half(ne, .27)],
    ['Neutrophil nucleus', '#7a4aa8', 'Split into 3 to 5 linked lobes, which is how it is recognized under a microscope.', () => [[-.11, .08], [-.02, -.06], [.1, .03], [.06, .13]].map(([x, y]) => blob(ne[0] + x, ne[1] + y, ne[2] + .06, .075, .05, 3, 3))],
    ['Lymphocyte', '#b9cdea', 'B cells make antibodies. T cells kill infected cells and direct the immune response.', () => [half(ly, .2), blob(ly[0], ly[1], ly[2] + .04, .155, .03, 3, 4)]],
    ['Monocyte', '#c8c3dd', 'The largest white cell. In tissue it becomes a macrophage that eats germs and debris.', () => [half(mo, .31, .05), at(new THREE.TorusGeometry(.12, .07, 14, 30, 4), mo[0], mo[1], mo[2] + .05)]],
    ['Eosinophil', '#f08a5c', 'Full of orange granules. It rises in allergies and some parasite infections.', () => [half(eo, .27), gr(eo, .25, 60, .024), ball(eo[0] - .08, eo[1] + .05, eo[2] + .07, .08, 3), ball(eo[0] + .09, eo[1] + .02, eo[2] + .07, .08, 3)]],
    ['Basophil', '#5a4fa0', 'The rarest. Its dark granules release histamine and heparin.', () => [half(ba, .25), gr(ba, .24, 46, .032)]],
  ]; } },

{ id: 'node', t: 'Inside a lymph node', y: ['lymphatic'], on: /node|lymph|thymus|spleen/i, L: 'lymph', size: 'Usually under 1 cm', v: [.1, .15, 1],
  w: 'A filter for body fluid. Lymph enters around the edge, passes millions of immune cells that check it for germs, and leaves at the dent. Nodes swell when they are busy.',
  d: 'B cells sit in cortical follicles and T cells in the paracortex. Germinal centers mark an active B cell response. Metastatic cells arrive through afferent vessels, so they lodge first in the subcapsular sinus.',
  make() { seed = 3; const E = (s, z = .05) => cut(mergeV(new THREE.IcosahedronGeometry(1, 24)).scale(1.15 * s, .8 * s, .6 * s), (x, y, q) => q < z && Math.hypot(x - 1.25 * s, y) > .34), Fo = range(8, i => { const a = .75 + i * (PI * 2 - 1.5) / 7; return [Math.cos(a) * .85, Math.sin(a) * .57, .03]; }); return [
    ['Capsule', '#e9d9bf', 'The tough outer coat.', () => E(1)],
    ['Outer cortex', '#a9cf7f', 'The outer zone, full of B cells.', () => E(.94, .02)],
    ['Follicles', '#6fae5f', 'Round clusters of B cells, which make antibodies.', () => Fo.map(q => ball(...q, [.15, .15, .1], 3))],
    ['Germinal centers', '#e6f2b0', 'Light centers where B cells multiply during an infection.', () => Fo.map(q => ball(q[0], q[1], .09, [.085, .085, .06], 3))],
    ['Inner cortex (paracortex)', '#7fb7d8', 'The T cell zone.', () => cut(mergeV(new THREE.IcosahedronGeometry(1, 20)).scale(.68, .42, .3), (x, y, z) => z < .09 && Math.hypot(x - .85, y) > .25)],
    ['Medulla', '#e0917f', 'Cords of plasma cells releasing antibodies, with wide channels between.', () => range(7, i => tube([[-.2 + rr(0, .1), -.25 + i * .085, .1], [.15, -.2 + i * .065 + rr(-.03, .03), .11], [.5, -.1 + i * .035, .1], [.78, i * .012 - .03, .08]], .028, 24, 7))],
    ['Incoming lymph vessels', '#f2e08c', 'Several vessels bring lymph in. One-way valves keep it moving forward.', () => [[-1, .75], [-1.35, .1], [-.9, -.8], [0, 1], [.1, -1]].map(([x, y]) => [taper([[x * 1.35, y * 1.35, .05], [x * 1.1, y * 1.12, .03], [x * .86, y * .8, 0]], .05, .045, 16, 10), ball(x * 1.18, y * 1.2, .035, .062, 2)])],
    ['Outgoing lymph vessel', '#d9b94a', 'One or two vessels carry filtered lymph out.', () => taper([[.75, .05, .05], [1.05, .1, .05], [1.35, .2, .05], [1.75, .22, .05]], .06, .08)],
    ['Artery', ART, 'Brings blood and fresh immune cells.', () => tube([[1.75, .02, .1], [1.2, -.02, .1], [.8, -.02, .12], [.35, .05, .13], [0, .15, .12]], .028)],
    ['Vein', VEI, 'Takes blood away.', () => tube([[1.75, -.14, .08], [1.2, -.12, .08], [.8, -.1, .1], [.35, -.1, .12], [0, -.18, .12]], .033)],
  ]; }, flow: [{ p: [[-1.35, 1, .15], [-.95, .7, .15], [-.4, .35, .18], [.4, .05, .2], [1.05, .12, .16], [1.75, .22, .16]], n: 8, r: .028, c: '#fff3a0' }, { p: [[-1.8, .13, .15], [-1.1, .08, .15], [-.3, 0, .2], [.5, .03, .2], [1.05, .1, .16], [1.75, .22, .16]], n: 8, r: .028, c: '#fff3a0' }] },

{ id: 'thyroid', t: 'Thyroid follicles', y: ['endocrine'], on: /thyroid gland|parathyroid/i, size: 'A follicle is about 0.05 to 0.5 mm', v: [.1, .1, 1],
  w: 'The thyroid is made of tiny hollow balls that store hormone. The cells around them pull iodine from the blood to make it.',
  d: 'TSH drives iodide uptake (NIS), thyroglobulin iodination by TPO, and release of T4 and T3. Most T3 is made from T4 in other tissues. Graves antibodies stimulate the TSH receptor; Hashimoto disease destroys follicles.',
  make() { seed = 6; const B = [[-.65, .35, 0, .42], [.3, .55, -.1, .34], [.85, -.1, 0, .38], [.05, -.35, .05, .44], [-.8, -.55, -.1, .33], [.75, .75, -.3, .25], [-.15, .1, -.5, .4], [.65, -.8, -.15, .28]]; return [
    ['Follicular cells', '#e08a72', 'A single ring of cells that makes thyroid hormone (T4 and T3).', () => B.map(([x, y, z, r]) => fib(Math.round(r * 230), (a, b, c) => c > .25 ? [] : ball(x + a * r, y + b * r, z + c * r, .056, 1)))],
    ['Colloid', '#f0b455', 'A gel holding weeks of stored hormone.', () => B.map(([x, y, z, r]) => cut(ball(x, y, z, r * .86, 5), (a, b, c) => c < z + r * .25)), { o: .85 }],
    ['C cells', '#7f8fe0', 'Make calcitonin, which helps lower blood calcium a little.', () => [[-.2, .32, .05], [.52, .2, .05], [-.42, -.2, .05], [.45, -.62, .05], [-.42, -.72, 0]].map(q => blob(...q, .07, .1))],
    ['Capillaries', ART, 'Bring iodine and carry hormone away. The thyroid has one of the richest blood supplies in the body.', () => B.slice(0, 5).map(([x, y, z, r], j) => range(2, k => tube(range(13, i => { const a = PI * .9 + i / 12 * PI * 1.25 + k * 2; return [x + Math.cos(a) * (r + .075), y + Math.sin(a) * (r + .075), z + .06 * Math.sin(i + k)]; }), .018, 50, 6)))],
  ]; } },

{ id: 'retina', t: 'Retina', y: ['nervous'], on: /retina|eyeball|optic|lens|cornea|vitreous|iris|sclera/i, L: 'sense', size: 'About 0.2 to 0.3 mm thick', v: [.45, .12, 1],
  w: 'The light-sensing layer at the back of the eye. Light comes from the top and passes through the nerve layers before it reaches the rods and cones at the bottom.',
  d: 'Rods (about 120 million) handle dim light; cones (about 6 million, densest in the fovea) handle color and detail. Macular degeneration damages pigment epithelium and cones; glaucoma kills ganglion cells.',
  make() { const X = range(13, i => -1.2 + i * .2), Z = [-.25, .1], cone = i => i % 4 === 1; return [
    ['Nerve fibers', NER, 'Axons of the ganglion cells. They gather to form the optic nerve.', () => range(5, i => tube([[-1.3, 1.16, -.35 + i * .14], [0, 1.19, -.35 + i * .14], [1.3, 1.16, -.35 + i * .14]], .02))],
    ['Ganglion cells', '#f09a4e', 'Send the final picture to the brain. Glaucoma damages them.', () => range(5, i => Z.map(z => { const x = -1 + i * .5; return [blob(x, .95, z, .095, .05), taper([[x, 1, z], [x + .03, 1.1, z], [x + .15, 1.16, z]], .022, .016, 8, 6), ...range(4, k => taper([[x, .92, z], [x + (k - 1.5) * .06, .8, z], [x + (k - 1.5) * .11, .7, z]], .018, .006, 6, 5))]; }))],
    ['Amacrine cells', '#c98be0', 'Link neighbors sideways and help detect motion.', () => [-.75, .25, 1].map(x => [ball(x, .52, .12, .055), tube([[x - .25, .64, .12], [x, .58, .12], [x + .25, .64, .12]], .01)])],
    ['Bipolar cells', '#6fbf8a', 'Pass signals from the light sensors to the ganglion cells.', () => X.filter((_, i) => i % 2 === 0).map(x => Z.map(z => [ball(x, .4, z, .06), tube([[x, .68, z], [x, .4, z], [x, .14, z]], .014)]))],
    ['Horizontal cells', '#e0b53f', 'Link sensors sideways to sharpen edges.', () => [-.5, .6].map(x => [ball(x, .24, .12, [.08, .045, .05]), tube([[x - .35, .15, .12], [x, .22, .12], [x + .35, .15, .12]], .012)])],
    ['Rods', '#8fa3c9', 'Work in dim light and see in black and white.', () => X.filter((_, i) => !cone(i)).map(x => Z.map(z => [cyl(x, -.05, z, .018, .36, 8), ball(x, -.05, z, .05, 2), cyl(x, -.55, z, .04, .62, 14)]))],
    ['Cones', '#e2605a', 'Work in bright light and see color and detail. Three types respond best to red, green and blue light.', () => X.filter((_, i) => cone(i)).map(x => Z.map(z => [cyl(x, -.05, z, .02, .36, 8), ball(x, -.08, z, .058, 2), cyl(x, -.47, z, .012, .46, 14, .075)]))],
    ['Pigment epithelium', '#4a342b', 'Feeds the rods and cones and recycles their worn parts.', () => X.concat(1.4).map(x => range(4, k => box(x - .1, -.97, -.4 + k * .2, .19, .14, .19)))],
    ['Choroid vessels', ART, 'A dense blood supply for the outer retina.', () => [tube([[-1.3, -1.14, -.2], [0, -1.18, -.1], [1.3, -1.13, -.2]], .05), tube([[-1.3, -1.16, .15], [0, -1.13, .1], [1.3, -1.17, .18]], .045)]],
  ]; }, flow: [-.7, .1, .9].map(x => ({ p: [[x, 1.75, .3], [x, .4, .3], [x, -.7, .3]], n: 3, r: .03, c: '#fffbd0', s: 1.6 })) },

{ id: 'tooth', t: 'Inside a tooth', y: ['skeletal', 'digestive'], on: /incisor|canine|molar|mandible|maxilla|gingiva/i, size: 'About 2 cm long', v: [.25, .2, 1],
  w: 'A molar cut in half. Hard enamel covers the crown, dentin lies below, and the soft center holds the nerve and blood vessels. That center is what a root canal treats.',
  d: 'Enamel has no cells and cannot regrow. Caries becomes painful at the dentin, where fluid movement in the tubules stimulates nerves, and pulpitis follows when it reaches the pulp.',
  make() { const k = z => (x, y, q) => q < z, crown = (s, z) => cut(blob(0, .62, 0, [.62 * s, .5 * s, .55 * s], .07, 5, 24), (x, y, q) => q < z && y > .28), root = (r, r2, z) => [-1, 1].map(s => cut(taper([[s * .22, .42, 0], [s * .34, -.2, 0], [s * .36, -.75, 0], [s * .3, -1.25, 0]], r, r2, 40, 28), k(z))); return [
    ['Enamel', '#f7f4ea', 'The hardest substance in the body. It cannot grow back, so protect it from acid and sugar.', () => crown(1, .02)],
    ['Dentin', '#ecd596', 'Bone-like layer full of tiny tubes. When exposed, cold and sweet things hurt.', () => [crown(.84, .05), root(.25, .08, .05)]],
    ['Pulp', '#d9544d', 'The living center with nerve and vessels. Infection here causes toothache.', () => cut(blob(0, .5, .02, [.3, .2, .2], .1, 4, 10), k(.1))],
    ['Root canals', '#e8746a', 'Narrow channels carrying the nerve and vessels to the tip.', () => root(.07, .02, .09)],
    ['Cementum', '#cfb98a', 'Thin hard layer covering the root, where the ligament attaches.', () => root(.275, .1, .0)],
    ['Periodontal ligament', '#e6a6a0', 'Tiny ropes that sling the tooth in its socket and cushion biting.', () => root(.32, .15, -.03)],
    ['Gum (gingiva)', '#e07f86', 'Seals around the neck of the tooth. Plaque makes it swell and bleed.', () => [-1, 1].map(s => cut(blob(s * .83, .2, 0, [.33, .26, .5], .05, 3, 10), k(.0)))],
    ['Jaw bone', '#e3d5b0', 'Holds the socket. It shrinks back in advanced gum disease.', () => { const sh = new THREE.Shape(); sh.moveTo(-1.15, .05); for (const [x, y] of [[-.66, .1], [-.72, -.6], [-.6, -1.35], [-.36, -1.48], [-.1, -1.3], [-.03, -.6], [0, -.1], [.03, -.6], [.1, -1.3], [.36, -1.48], [.6, -1.35], [.72, -.6], [.66, .1], [1.15, .05], [1.15, -1.75], [-1.15, -1.75]]) sh.lineTo(x, y); return new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: false }).translate(0, 0, -.5); }],
    ['Nerve', NER, 'Carries pain from the tooth.', () => [-1, 1].map(s => tube([[s * .7, -1.62, .05], [s * .32, -1.5, .1], [s * .32, -1.1, .12], [s * .35, -.3, .12], [s * .1, .45, .14]], .016))],
    ['Artery and vein', ART, 'Feed the pulp through the root tip.', () => [-1, 1].map(s => tube([[s * .75, -1.66, .05], [s * .28, -1.52, .1], [s * .28, -1.1, .12], [s * .3, -.3, .12], [s * .05, .55, .14]], .016))],
  ]; } },

{ id: 'cell', t: 'Inside a cell', y: ['nervous', 'endocrine'], on: null, size: 'About 0.01 to 0.03 mm', v: [.1, .25, 1],
  w: 'The building block of every part of the body. This one is cut open to show the small machines inside. You have tens of trillions.',
  d: 'Proteins made on rough ER pass through the Golgi for sorting. Mitochondria make most ATP by oxidative phosphorylation and carry their own maternally inherited DNA.',
  make() { seed = 19; const inb = () => { for (;;) { const p = [rr(-.95, .95), rr(-.85, .85), rr(-.3, .1)]; const d = Math.hypot(p[0], p[1]); if (d < .92 && Math.hypot(p[0] + .2, p[1] - .1) > .55) return p; } }; return [
    ['Cell membrane', '#f0b9a0', 'A thin, oily skin that controls what goes in and out.', () => cut(blob(0, 0, 0, [1.12, 1.02, .8], .03, 3, 30), (x, y, z) => z < .02)],
    ['Cytoplasm', '#bfe3df', 'The jelly-like fluid that fills the cell.', () => cut(blob(0, 0, -.02, [1.06, .96, .74], .03, 3, 24), (x, y, z) => z < -.12), { o: .35 }],
    ['Nucleus', '#8a6ac0', 'Stores the DNA, the instructions for making every protein.', () => cut(ball(-.2, .1, 0, .42, 8), (x, y, z) => z < .18 || x < -.2)],
    ['Nucleolus', '#4d327f', 'Builds the parts of ribosomes.', () => ball(-.12, .14, .12, .13)],
    ['Chromatin (DNA)', '#d9b8f5', 'DNA wound around proteins. Unwound it would stretch about 2 meters.', () => tube(range(70, i => [-.2 + Math.cos(i * 1.9) * .27 * Math.sin(i * .6), .1 + Math.sin(i * 1.3) * .29, .1 + .07 * Math.sin(i * 2.3)]), .016, 420, 5)],
    ['Rough ER', '#6fa8dc', 'Folded sheets dotted with ribosomes that make proteins for export.', () => range(4, k => { const r = .5 + k * .075; return at(new THREE.TorusGeometry(r, .022, 8, 50, 1.7), -.2, .1, .03, [0, 0, 3.5 + k * .05], [1, 1, 2.2]); })],
    ['Ribosomes', '#24406b', 'Tiny machines that read instructions and build proteins.', () => [range(60, i => { const k = i % 4, r = .5 + k * .075 + .03, a = 3.55 + (i / 60) * 1.6; return ball(-.2 + Math.cos(a) * r, .1 + Math.sin(a) * r, .09, .014, 1); }), range(40, () => ball(...inb(), .014, 1))]],
    ['Smooth ER', '#8fd0c0', 'Makes fats and breaks down medicines. Liver cells have plenty.', () => range(5, i => tube(range(8, j => [.35 + j * .07, .55 + Math.sin(j * 1.3 + i) * .07 + i * .035 - .05, -.02 + .05 * Math.cos(j + i * 2)]), .018, 40, 7))],
    ['Golgi apparatus', '#f2b84b', 'The post office. It packs and addresses proteins.', () => [range(5, k => at(new THREE.TorusGeometry(.3 - k * .035, .024, 8, 36, 1.9), .52, -.38 + k * .035, .04, [0, 0, 3.8], [1, .7, 2.4])), ...range(7, i => ball(.35 + i * .07, -.14 + (i % 2) * .05, .05, .03, 2))]],
    ['Mitochondria', '#e0604c', 'Turn food and oxygen into energy.', () => [[.72, .1, .3], [.15, -.68, 1.2], [-.55, -.55, .7], [.25, .68, 2], [-.75, .48, 2.2], [.85, -.2, 1.5]].map(([x, y, a]) => [cut(at(new THREE.CapsuleGeometry(.07, .18, 8, 18), x, y, .02, [0, 0, a]), (p, q, z) => z < .05), ...range(4, j => { const o = (j - 1.5) * .055; return ball(x - Math.sin(a) * o, y + Math.cos(a) * o, .045, [.045, .045, .015], 1); })])],
    ['Lysosomes', '#9ccb55', 'Recycling sacs that digest waste.', () => [[.05, -.45], [.62, .36], [-.3, -.72], [-.85, -.1]].map(([x, y]) => ball(x, y, .03, .065))],
    ['Centrioles', '#e8e0a8', 'Organize the threads that pull chromosomes apart when a cell divides.', () => [range(9, i => cyl(.42 + Math.cos(i * .698) * .04, .12, .06 + Math.sin(i * .698) * .04, .011, .14, 8)), range(9, i => new THREE.CylinderGeometry(.011, .011, .14, 8).rotateZ(PI / 2).translate(.45, .0 + Math.cos(i * .698) * .04 - .02, .06 + Math.sin(i * .698) * .04))]],
  ]; } },

{ id: 'dna', t: 'DNA', y: ['endocrine'], on: null, size: '2 nanometers wide', v: [.1, .05, 1],
  w: 'The instruction molecule inside almost every cell. Two strands twist around each other, joined by four kinds of chemical letters. The order of the letters is the code.',
  d: 'B-form DNA: right-handed, about 10.5 base pairs per turn. A pairs with T by two hydrogen bonds, G with C by three. The human genome is about 3 billion base pairs with roughly 20,000 protein-coding genes.',
  make() { const n = 32, p = (i, o) => { const a = i * .598 + o; return v(Math.cos(a) * .42, -1.6 + i * .1, -Math.sin(a) * .42); }, seq = range(n, i => [0, 1, 2, 3, 1, 0, 3, 2, 2, 0, 1][(i * 7) % 11]), rung = (t, half) => range(n, i => { const a = p(i, 0), b = p(i, 2.35), m = a.clone().lerp(b, .5); return [half ? (seq[i] + 2 * (seq[i] % 2 ? 0 : 0)) : 0, i, a, b, m]; }), base = k => range(n, i => { const a = p(i, 0), b = p(i, 2.35), m = a.clone().lerp(b, .5), s = seq[i], pr = { 0: 1, 1: 0, 2: 3, 3: 2 }[s], o = []; if (s === k) o.push(tube([a, a.clone().lerp(m, .5), m], .04, 3, 8)); if (pr === k) o.push(tube([m, m.clone().lerp(b, .5), b], .04, 3, 8)); return o; }); return [
    ['Strand 1 (sugar and phosphate)', '#5b9bd5', 'The outer rail. It holds the letters in order.', () => tube(range(n, i => p(i, 0)), .065, 260, 12)],
    ['Strand 2', '#4a6fc0', 'The opposite rail, running in the other direction.', () => tube(range(n, i => p(i, 2.35)), .065, 260, 12)],
    ['Adenine (A)', '#e2605a', 'Always pairs with T.', () => base(0)], ['Thymine (T)', '#f2c14e', 'Always pairs with A.', () => base(1)], ['Guanine (G)', '#5dbb7a', 'Always pairs with C.', () => base(2)], ['Cytosine (C)', '#b07be0', 'Always pairs with G.', () => base(3)],
  ]; } },

{ id: 'female', t: 'Female reproductive organs', y: ['reproductive'], on: /ovar|uter|urinary bladder/i, size: 'The uterus is about 7 to 8 cm long', v: [0, .12, 1],
  w: 'The uterus from the front, with its left half cut open. Each month an ovary releases an egg, which travels along the tube. A pregnancy grows in the lining of the uterus.',
  d: 'Fertilization usually happens in the ampulla. The uterine artery crosses above the ureter ("water under the bridge"), a key hazard in hysterectomy. Most cervical cancer starts in the transformation zone and is caused by HPV.',
  make() { const half = (x, y, z) => x < 0 || z < .0, ut = (s, k = half) => cut(new THREE.LatheGeometry(new THREE.SplineCurve([[.001, .62], [.34, .58], [.5, .36], [.44, .05], [.27, -.3], [.21, -.52], [.001, -.54]].map(p => new THREE.Vector2(p[0] * s, .05 + (p[1] - .05) * s))).getPoints(40), 72).scale(1, 1, .62), k), T = s => curve([[s * .42, .48, 0], [s * .75, .62, .02], [s * 1.1, .6, .04], [s * 1.38, .4, .06], [s * 1.36, .18, .08]]); return [
    ['Outer coat (perimetrium)', '#e9c9bd', 'Smooth outer covering of the uterus.', () => ut(1)],
    ['Muscle wall (myometrium)', '#c4635a', 'Thick muscle that contracts in labor and causes period cramps. Fibroids grow here.', () => ut(.95, (x, y, z) => z < .015)],
    ['Lining (endometrium)', '#e8848a', 'Thickens every month to prepare for pregnancy, then sheds as a period.', () => cut(new THREE.LatheGeometry(new THREE.SplineCurve([[.001, .4], [.24, .36], [.16, .1], [.07, -.2], [.045, -.34]].map(p => new THREE.Vector2(...p))).getPoints(30), 48).scale(1, 1, .5), (x, y, z) => z < .06 && true)],
    ['Cervix', '#d99a8e', 'The neck of the uterus. It opens in labor. A Pap or HPV test samples cells here.', () => cut(taper([[0, -.38, 0], [0, -.55, .01], [0, -.72, .02]], .2, .22, 20, 40), half)],
    ['Vagina', '#dba3a0', 'A muscular passage from the cervix to the outside.', () => cut(taper([[0, -.62, .02], [0, -1.05, .05], [0, -1.5, .1]], .27, .22, 30, 40).scale(1, 1, .6), half)],
    ['Fallopian tubes', '#e0958a', 'Carry the egg to the uterus. Fertilization usually happens in the wider outer part.', () => [-1, 1].map(s => taper(T(s), .05, .11, 50, 18))],
    ['Fimbriae', '#ee9c98', 'Soft fingers that sweep the released egg into the tube.', () => [-1, 1].map(s => range(11, i => { const a = i * .571; return taper([[s * 1.36, .2, .08], [s * 1.36 + Math.cos(a) * .12, .1, .08 + Math.sin(a) * .1], [s * 1.33 + Math.cos(a) * .17, -.02 - (i % 3) * .03, .08 + Math.sin(a) * .14]], .035, .012, 10, 6); }))],
    ['Ovaries', '#f0dcc8', 'Store eggs and make estrogen and progesterone.', () => [blob(-1.02, .08, -.02, [.22, .15, .14], .06, 4), cut(blob(1.02, .08, -.02, [.22, .15, .14], .06, 4, 12), (x, y, z) => z < .03)]],
    ['Follicles', '#f2c25a', 'Each holds one egg. The largest releases its egg at ovulation.', () => [[.9, .12, .03], [.98, .02, .035], [1.1, .0, .045], [1.12, .14, .065]].map(([x, y, r]) => [cut(ball(x, y, .02, r, 4), (a, b, c) => c < .045), ball(x, y, .02, r * .35, 2)])],
    ['Ovarian ligament', '#d9cdb0', 'Ties the ovary to the uterus.', () => [-1, 1].map(s => tube([[s * .47, .32, -.02], [s * .65, .2, -.03], [s * .83, .1, -.02]], .025))],
    ['Broad ligament', '#f0d5c5', 'A fold of tissue that drapes over the uterus and tubes like a sheet.', () => [-1, 1].map(s => { const sh = new THREE.Shape(); sh.moveTo(s * .25, -.45); sh.lineTo(s * .45, .44); sh.quadraticCurveTo(s * .8, .66, s * 1.3, .42); sh.lineTo(s * 1.4, -.1); sh.quadraticCurveTo(s * .9, -.5, s * .25, -.45); return new THREE.ShapeGeometry(sh, 16).translate(0, 0, -.08); }), { o: .35 }],
    ['Uterine arteries', ART, 'The main blood supply. They grow greatly in pregnancy.', () => [-1, 1].map(s => tube([[s * 1.5, -.75, 0], [s * .8, -.62, .05], [s * .36, -.5, .08], [s * .36, -.3, .1], [s * .42, -.15, .08], [s * .44, .0, .1], [s * .55, .15, .06], [s * .56, .32, .05]], .026))],
    ['Ureters', '#e3cb7a', 'Urine tubes that pass just under the uterine artery. Surgeons protect them carefully.', () => [-1, 1].map(s => tube([[s * .95, .1, -.28], [s * .85, -.35, -.18], [s * .6, -.68, -.02], [s * .3, -.95, .16]], .032))],
  ]; } },
];

export function buildScene(def) {
  seed = 1; const g = new THREE.Group(), parts = (def._p ??= def.make()), mats = [];
  parts.forEach((p, i) => {
    const o = p[4]?.o ?? 1, geo = merge([p[3]()]);
    const m = new THREE.MeshStandardMaterial({ color: p[1], roughness: .55, metalness: 0, side: THREE.DoubleSide, transparent: o < 1, opacity: o, depthWrite: o >= .8 });
    const q = new THREE.Mesh(geo, m); q.userData.i = i; q.renderOrder = o < 1 ? 2 : 0; g.add(q); mats.push(m);
  });
  const bb = new THREE.Box3().setFromObject(g), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), k = 1.3 / Math.max(s.x, s.y, s.z);
  const flows = (def.flow || []).map(f => { const im = new THREE.InstancedMesh(f.r > .034 ? rbc(f.r) : new THREE.IcosahedronGeometry(f.r, 2), new THREE.MeshStandardMaterial({ color: f.c, roughness: .4, emissive: f.c, emissiveIntensity: .3 }), f.n); im.userData.flow = { c: curve(f.p), n: f.n, s: f.s || 1 }; im.frustumCulled = false; g.add(im); return im; });
  g.scale.setScalar(k); g.position.copy(c).multiplyScalar(-k); const root = new THREE.Group(); root.add(g); root.updateMatrixWorld(true);
  return { root, flows, box: [[-s.x * k / 2, -s.y * k / 2, -s.z * k / 2], [s.x * k / 2, s.y * k / 2, s.z * k / 2]], meshes: g.children.filter(x => x.userData.i != null) };
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = v(1, 1, 1), P0 = v(0, 0, 0);
export function moveFlows(fl, t) { for (const im of fl) { const f = im.userData.flow; for (let i = 0; i < f.n; i++) { const u = (i / f.n + t * .00006 * f.s) % 1; f.c.getPoint(u, P0); Q.setFromAxisAngle(v(.5, .3, .8).normalize(), i * 2 + t * .0008); im.setMatrixAt(i, M4.compose(P0, Q, ONE)); } im.instanceMatrix.needsUpdate = true; } }
export const partsOf = d => (d._p ??= d.make());
