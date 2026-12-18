// VIDEO 14 — "Airnya Naik Sendiri, Pompanya Tanpa Mesin" (19 Des 2026, slot 09:00).
// Pompa hidram, karakter kustom Damar + Laras, 15 take, timing suara H nyata.
import '@fontsource/archivo-black/400.css';
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {CAPS, TAKES, TOTAL} from './timing';
export {TOTAL};

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
type V3 = [number, number, number];
const l3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- tekstur painterly ----------
const texCache = new Map<string, THREE.Texture>();
function makeTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  let t = texCache.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  texCache.set(key, t); return t;
}
const strokes = (g: CanvasRenderingContext2D, w: number, h: number, n: number, cols: string[], seed = 0, alpha = 0.32) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[i % cols.length]; g.globalAlpha = alpha * (0.5 + rnd(seed + i) * 0.8);
    g.save(); g.translate(rnd(seed + i * 7) * w, rnd(seed + i * 11) * h); g.rotate((rnd(seed + i * 3) - 0.5) * 0.16);
    g.beginPath(); g.ellipse(0, 0, 50 + rnd(seed + i * 5) * 170, 6 + rnd(seed + i * 13) * 16, 0, 0, 7); g.fill(); g.restore();
  }
  g.globalAlpha = 1;
};
const groundTex = (base: string, cols: string[], seed: number) => makeTex('g' + base + seed, 1024, 1024, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024); strokes(g, 1024, 1024, 240, cols, seed);
});
const skyTex = (top: string, mid: string, low: string, seed: number) => makeTex('s' + top + seed, 512, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, low);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  strokes(g, 512, 1024, 90, ['#ffffff', mid, low], seed, 0.13);
});
const boardTex = (lines: string[], bg = '#1f4d3a', fg = '#f7ead2') => makeTex('b' + lines.join('|') + bg, 1024, 512, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
  strokes(g, 1024, 512, 60, ['#ffffff', '#000000'], 7, 0.08);
  g.strokeStyle = fg; g.lineWidth = 14; g.strokeRect(26, 26, 972, 460);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = lines.length > 1 ? 140 : 180;
  g.font = `900 ${fs}px Archivo Black, Arial Black, sans-serif`;
  lines.forEach((s, i) => g.fillText(s, 512, 512 / 2 + (i - (lines.length - 1) / 2) * (fs * 1.18)));
});
const faceTex = (expr: string) => makeTex('f' + expr, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = '#ffd9b3'; g.strokeStyle = '#14100c'; g.lineWidth = 13;
  g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#14100c';
  const ey = expr === 'wow' ? 108 : 116;
  g.beginPath(); g.arc(88, ey, 11, 0, 7); g.arc(168, ey, 11, 0, 7); g.fill();
  g.lineWidth = 10; g.lineCap = 'round'; g.beginPath();
  if (expr === 'smile') g.arc(128, 148, 42, 0.25, Math.PI - 0.25);
  else if (expr === 'wow') { g.moveTo(150, 182); g.arc(128, 182, 22, 0, 7); }
  else if (expr === 'panic') { g.moveTo(92, 196); g.quadraticCurveTo(128, 172, 164, 196); }
  else { g.moveTo(100, 182); g.quadraticCurveTo(128, 194, 156, 182); }
  g.stroke();
  if (expr === 'panic' || expr === 'wow') {
    g.lineWidth = 9; g.beginPath();
    g.moveTo(66, 82); g.lineTo(110, 70); g.moveTo(146, 70); g.lineTo(190, 82); g.stroke();
  }
});
const glowTex = () => makeTex('glow', 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

// ---------- primitif ----------
const M = ({c, r = 0.85, e, ei = 0}: any) => (
  <meshStandardMaterial color={c} roughness={r} metalness={0.04} emissive={e || '#000000'} emissiveIntensity={ei} />
);
const Box = ({p, s, c, rot, tex, e, ei}: any) => (
  <mesh position={p} rotation={rot || [0, 0, 0]} castShadow receiveShadow>
    <boxGeometry args={s} />
    {tex ? <meshStandardMaterial map={tex} roughness={0.9} /> : <M c={c} e={e} ei={ei} />}
  </mesh>
);
const Cyl = ({p, r, h, c, rot, seg = 20, e, ei}: any) => (
  <mesh position={p} rotation={rot || [0, 0, 0]} castShadow receiveShadow>
    <cylinderGeometry args={[r, r, h, seg]} />
    <M c={c} e={e} ei={ei} />
  </mesh>
);
const Sph = ({p, r, c, s, e, ei}: any) => (
  <mesh position={p} scale={s || [1, 1, 1]} castShadow>
    <sphereGeometry args={[r, 20, 16]} />
    <M c={c} e={e} ei={ei} />
  </mesh>
);
const Plane = ({p, s, c, rot, tex, transparent, opacity}: any) => (
  <mesh position={p} rotation={rot || [0, 0, 0]} receiveShadow>
    <planeGeometry args={s} />
    {tex ? <meshStandardMaterial map={tex} roughness={0.95} transparent={!!transparent} opacity={opacity ?? 1} side={THREE.DoubleSide} />
      : <meshStandardMaterial color={c} roughness={0.95} transparent={!!transparent} opacity={opacity ?? 1} side={THREE.DoubleSide} />}
  </mesh>
);
// pipa lurus antara dua titik di bidang XY
const Pipe = ({a, b, r = 0.16, c = '#3f6d8e'}: {a: V3; b: V3; r?: number; c?: string}) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  return <Cyl p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} r={r} h={len} c={c}
    rot={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]} />;
};
const Joint = ({p, r = 0.24, c = '#2e546e'}: any) => <Sph p={p} r={r} c={c} />;

// titik air mengalir menyusuri polyline
const Flow = ({pts, t, n = 16, speed = 0.22, col = '#7fd4f2', r = 0.11, on = 1}: any) => {
  if (on <= 0.02) return null;
  const segs: number[] = []; let tot = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]);
    segs.push(d); tot += d;
  }
  const dots = [];
  for (let i = 0; i < n; i++) {
    let u = ((t * speed + i / n) % 1) * tot;
    let j = 0; while (j < segs.length - 1 && u > segs[j]) { u -= segs[j]; j++; }
    const f = segs[j] ? u / segs[j] : 0;
    const p = l3(pts[j], pts[j + 1], f);
    dots.push(<group key={i} position={p}>
      <Sph p={[0, 0, 0]} r={r} c={col} e="#3fa8d8" ei={0.9 * on} />
      <sprite scale={[r * 5, r * 5, 1]}>
        <spriteMaterial map={glowTex()} color="#9fdcf7" transparent opacity={0.5 * on} depthWrite={false} />
      </sprite>
    </group>);
  }
  return <group>{dots}</group>;
};
// semburan / percikan dari satu titik
const Spray = ({p, t, n = 22, power = 1, dir = 1, col = '#aee6fa'}: any) => {
  const drops = [];
  for (let i = 0; i < n; i++) {
    const u = (t * 1.6 + rnd(i * 3) ) % 1;
    const ang = (0.5 + rnd(i * 7) * 0.9) * dir;
    const x = p[0] + Math.sin(ang) * u * 2.2 * power;
    const y = p[1] + Math.cos(ang * 0.6) * u * 1.5 * power - u * u * 2.4 * power;
    drops.push(<Sph key={i} p={[x, Math.max(0.06, y), p[2] + (rnd(i * 13) - 0.5) * 0.5]} r={0.07 + rnd(i) * 0.05} c={col} e="#5cb8e0" ei={0.6} />);
  }
  return <group>{drops}</group>;
};

// ---------- latar ----------
const Backdrop = ({sky, ground, seed = 1, sun = true, dusk = false}: any) => (
  <group>
    <Plane p={[0, 16, -46]} s={[170, 62]} tex={skyTex(sky[0], sky[1], sky[2], seed)} />
    {sun && <Sph p={[dusk ? -13 : 12, dusk ? 5.5 : 11.5, -44]} r={dusk ? 2.6 : 2.1}
      c={dusk ? '#ff9a4d' : '#ffe9a8'} e={dusk ? '#ff7a2d' : '#ffd76a'} ei={0.9} s={[1, 1, 0.25]} />}
    {[[-16, 10.5, 1.15], [7, 13, 0.9], [20, 9, 1.3], [-4, 14.5, 0.7]].map(([x, y, s]: any, i) => (
      <group key={i} position={[x, y, -43]} scale={[s, s, 1]}>
        <Sph p={[0, 0, 0]} r={1.6} c={dusk ? '#e8b7a0' : '#ffffff'} s={[1.7, 0.55, 0.3]} />
        <Sph p={[1.5, 0.35, 0]} r={1.15} c={dusk ? '#f2c9ae' : '#ffffff'} s={[1.5, 0.55, 0.3]} />
        <Sph p={[-1.6, 0.3, 0]} r={1.05} c={dusk ? '#e0a98f' : '#f4f8ff'} s={[1.4, 0.5, 0.3]} />
      </group>
    ))}
    <Plane p={[-14, 1.9, -34]} s={[80, 7]} c={dusk ? '#7a6a8a' : '#8fb8a4'} rot={[0, 0, 0.05]} />
    <Plane p={[16, 1.2, -27]} s={[85, 5]} c={dusk ? '#5f5a72' : '#6fa287'} rot={[0, 0, -0.04]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]} receiveShadow>
      <planeGeometry args={[170, 95]} />
      <meshStandardMaterial map={groundTex(ground[0], ground.slice(1), seed * 13)} roughness={1} />
    </mesh>
  </group>
);
const Tree = ({p, s = 1, c = '#4e7d52'}: any) => (
  <group position={p} scale={[s, s, s]}>
    <Cyl p={[0, 0.8, 0]} r={0.14} h={1.6} c="#6b4a2f" />
    <Sph p={[0, 2.3, 0]} r={1.25} c={c} s={[1, 1.15, 1]} />
    <Sph p={[0.8, 1.8, 0.2]} r={0.85} c={c} />
    <Sph p={[-0.8, 1.9, -0.1]} r={0.8} c={c} />
  </group>
);
// lereng bukit bidang miring besar + sungai di kaki
const Hill = ({t = 0, dusk = false}: any) => (
  <group>
    <Box p={[7.5, 1.15, -3.5]} s={[26, 0.5, 15]} c={dusk ? '#6a7a52' : '#7ab068'} rot={[0, 0, 0.21]} />
    <Box p={[7.5, 0.55, -3.5]} s={[26, 1.6, 15]} c={dusk ? '#5d6e46' : '#67975a'} rot={[0, 0, 0.21]} />
    {/* sungai */}
    <Box p={[-9.5, 0.09, 0.5]} s={[13, 0.18, 5.2]} c="#4fa8cf" e="#2e7fa8" ei={0.25} />
    <Flow pts={[[-15.5, 0.24, 1.6], [-3.5, 0.24, 1.6]]} t={t} n={14} speed={0.14} r={0.1} />
    <Flow pts={[[-15.5, 0.24, -0.7], [-3.5, 0.24, -0.7]]} t={t + 0.4} n={12} speed={0.11} r={0.09} />
    {[[-13, 2.9], [-7, 3.1], [-4.2, -1.8], [-12.5, -1.9]].map(([x, z], i) => (
      <Sph key={i} p={[x, 0.22, z]} r={0.55 + rnd(i) * 0.3} c="#8a9099" s={[1.2, 0.55, 1]} />
    ))}
  </group>
);
const House = ({p, s = 1, wall = '#e8d9b8', roof = '#a84a32'}: any) => (
  <group position={p} scale={[s, s, s]}>
    <Box p={[0, 0.95, 0]} s={[2.6, 1.9, 2.1]} c={wall} />
    <Box p={[0, 2.15, 0]} s={[3.1, 0.24, 2.6]} c={roof} rot={[0, 0, 0.1]} />
    <Box p={[0, 2.42, 0]} s={[2.2, 0.2, 2.2]} c={roof} rot={[0, 0, -0.08]} />
    <Box p={[-0.55, 0.72, 1.07]} s={[0.72, 1.4, 0.06]} c="#5d4a33" />
    <Box p={[0.68, 1.25, 1.07]} s={[0.75, 0.75, 0.06]} c="#ffe9b8" e="#ffca6a" ei={0.35} />
  </group>
);
const Garden = ({p, rows = 4}: any) => (
  <group position={p}>
    <Box p={[0, 0.1, 0]} s={[6.4, 0.2, 3.4]} c="#6e5138" />
    {Array.from({length: rows}).map((_, i) => (
      <group key={i} position={[0, 0.2, -1.25 + i * 0.85]}>
        {[-2.6, -1.3, 0, 1.3, 2.6].map((x, j) => (
          <group key={j} position={[x, 0, 0]}>
            <Cyl p={[0, 0.22, 0]} r={0.045} h={0.45} c="#4e7d52" />
            <Sph p={[0, 0.55, 0]} r={0.3} c={j % 2 ? '#5d9a4e' : '#6fae56'} s={[1.15, 0.8, 1]} />
          </group>
        ))}
      </group>
    ))}
  </group>
);
// tangki di atas menara kayu, level air naik
const Tank = ({p, level = 0.6, s = 1}: any) => (
  <group position={p} scale={[s, s, s]}>
    {[[-1.25, -0.95], [1.25, -0.95], [-1.25, 0.95], [1.25, 0.95]].map(([x, z], i) => (
      <Box key={i} p={[x * 0.85, 1.6, z * 0.85]} s={[0.24, 3.4, 0.24]} c="#6e5138" rot={[z * 0.08, 0, -x * 0.08]} />
    ))}
    <Box p={[0, 3.35, 0]} s={[3.4, 0.22, 2.9]} c="#5d4a33" />
    <Cyl p={[0, 4.65, 0]} r={1.55} h={2.4} c="#3f7d9e" seg={28} />
    <Cyl p={[0, 5.95, 0]} r={1.62} h={0.28} c="#2e5e78" seg={28} />
    <Cyl p={[0, 3.6 + level * 2.0, 1.02]} r={1.28} h={0.14} c="#9fdcf7" e="#5cb8e0" ei={0.5} rot={[Math.PI / 2.6, 0, 0]} />
    <Plane p={[0, 4.65, 1.58]} s={[2.3, 0.95]} tex={boardTex(['TANGKI'], '#1f4d3a', '#aee6fa')} />
    <Pipe a={[1.3, 3.6, 0.6]} b={[1.3, 0.4, 0.6]} r={0.11} c="#2e546e" />
    <Cyl p={[1.3, 0.55, 0.6]} r={0.17} h={0.3} c="#c8a24a" rot={[0, 0, Math.PI / 2]} />
  </group>
);

// ---------- pompa hidram ----------
// valve: 0 terbuka penuh (menyembur), 1 menutup rapat. press: denyut tekanan 0..1
const Pump = ({p, s = 1, valve = 0, press = 0, t = 0, spray = true, label = true}: any) => {
  const discY = lerp(0.62, 1.06, sm(valve));
  const shake = press > 0.55 ? Math.sin(t * 55) * 0.035 * press : 0;
  return (
    <group position={[p[0] + shake, p[1], p[2]]} scale={[s, s, s]}>
      <Box p={[0, 0.16, 0]} s={[2.5, 0.32, 1.7]} c="#7a7f85" />
      {/* badan pompa */}
      <Cyl p={[0, 0.72, 0]} r={0.52} h={0.85} c="#8a4a2e" seg={24} />
      <Cyl p={[0, 1.18, 0]} r={0.58} h={0.16} c="#6e3a24" seg={24} />
      {/* katup buang: cakram naik-turun di atas badan */}
      <Cyl p={[-0.62, 1.28, 0]} r={0.13} h={0.55} c="#39424c" />
      <group position={[-0.62, 1.28 + discY * 0.55, 0]}>
        <Cyl p={[0, 0, 0]} r={0.34} h={0.13} c="#c83a2e" seg={24} />
        <Sph p={[0, 0.16, 0]} r={0.15} c="#39424c" />
      </group>
      {spray && valve < 0.55 && <Spray p={[-0.62, 1.55 + discY * 0.4, 0]} t={t} power={1.15 * (1 - valve)} dir={-1} />}
      {/* katup hantar + tabung udara */}
      <Cyl p={[0.68, 1.5, 0]} r={0.2} h={0.75} c="#b87333" />
      <group position={[0.68, 2.95, 0]}>
        <Cyl p={[0, 0, 0]} r={0.62} h={1.9} c="#3f7d9e" seg={26} />
        <Sph p={[0, 0.95, 0]} r={0.62} c="#2e5e78" s={[1, 0.55, 1]} />
        {/* udara termampatkan: pita putih menyusut saat tekanan naik */}
        <Cyl p={[0, 0.55 - press * 0.22, 0]} r={0.645} h={0.55 - press * 0.3} c="#eaf7fd" e="#bfe9fa" ei={0.3} seg={26} />
        {label && <Plane p={[0, -0.35, 0.64]} s={[1.05, 0.52]} tex={boardTex(['UDARA'], '#1f4d3a', '#aee6fa')} />}
      </group>
      {label && <Plane p={[0, 0.72, 0.55]} s={[1.15, 0.55]} tex={boardTex(['HIDRAM'], '#4a2c1a', '#f2c14e')} />}
      {/* denyut tekanan */}
      {press > 0.12 && [0.9, 1.45, 2.0].map((rr, i) => (
        <mesh key={i} position={[0, 1.15, 0.75]} rotation={[0, 0, 0]}>
          <ringGeometry args={[rr * press + 0.25, rr * press + 0.38, 40]} />
          <meshBasicMaterial color="#ffd76a" transparent opacity={0.55 * press * (1 - i * 0.28)} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};
const Board = ({p, lines, s = 1, rotY = 0, bg}: any) => (
  <group position={p} rotation={[0, rotY, 0]} scale={[s, s, s]}>
    <Box p={[-1.5, 1.1, -0.08]} s={[0.18, 2.2, 0.18]} c="#5a4230" />
    <Box p={[1.5, 1.1, -0.08]} s={[0.18, 2.2, 0.18]} c="#5a4230" />
    <Box p={[0, 2.55, 0]} s={[4.3, 2.15, 0.14]} c="#1f4d3a" />
    <Plane p={[0, 2.55, 0.09]} s={[4.3, 2.15]} tex={boardTex(lines, bg)} />
  </group>
);
const Bucket = ({p, rot = 0}: any) => (
  <group position={p} rotation={[0, 0, rot]}>
    <Cyl p={[0, 0, 0]} r={0.3} h={0.55} c="#3f6d8e" seg={18} />
    <Cyl p={[0, 0.26, 0]} r={0.27} h={0.06} c="#9fdcf7" seg={18} />
    <Box p={[0, 0.42, 0]} s={[0.62, 0.06, 0.06]} c="#39424c" />
  </group>
);

// ---------- tokoh stickman datar: Damar + Laras ----------
type Pose = {aL: number; aR: number; fL: number; fR: number; lL: number; lR: number; lean: number; bob: number; head: number; expr: string};
const poseOf = (act: string, t: number): Pose => {
  const s = Math.sin;
  const base: Pose = {aL: 0.25, aR: -0.25, fL: 0.25, fR: -0.25, lL: 0.14, lR: -0.14, lean: 0, bob: s(t * 2.2) * 0.02, head: 0, expr: 'normal'};
  switch (act) {
    case 'pointR': return {...base, aR: -1.95, fR: -0.1, lean: 0.06, expr: 'smile'};
    case 'pointUp': return {...base, aR: -2.75, fR: -0.15, head: -0.22, expr: 'wow'};
    case 'carry': { const w = s(t * 6.2); return {...base, lL: w * 0.55, lR: -w * 0.55, aL: 0.5, aR: -0.5, fL: 0.85, fR: -0.85, bob: Math.abs(s(t * 6.2)) * 0.05, lean: 0.16, expr: 'panic'}; }
    case 'kneel': return {...base, lL: 1.35, lR: -0.25, bob: -0.52, lean: 0.34, aR: -1.5, fR: -0.35, aL: 0.5, fL: 0.5};
    case 'connect': return {...base, lean: 0.3, aR: -1.45, fR: -0.3 + s(t * 5) * 0.12, aL: 0.75, fL: 0.65, expr: 'smile'};
    case 'thumbs': return {...base, aR: -2.35, fR: -0.55, expr: 'smile', bob: Math.abs(s(t * 3.4)) * 0.05};
    case 'shrug': return {...base, aL: 1.15, aR: -1.15, fL: 1.15, fR: -1.15, head: 0.14, expr: 'wow'};
    case 'wave': return {...base, aR: -2.8, fR: -0.25 + s(t * 7) * 0.5, expr: 'smile'};
    case 'walk': { const w = s(t * 7.5); return {...base, lL: w * 0.62, lR: -w * 0.62, aL: w * 0.55, aR: -w * 0.55, fL: 0.3, fR: -0.3, bob: Math.abs(s(t * 7.5)) * 0.06, lean: 0.08}; }
    case 'celebrate': return {...base, aL: 2.85, aR: -2.85, fL: 0.2, fR: -0.2, bob: Math.abs(s(t * 5.2)) * 0.16, expr: 'smile'};
    case 'lookUp': return {...base, head: -0.3, aL: 0.45, aR: -0.45, expr: 'wow'};
    case 'no': return {...base, aL: 0.9, aR: -0.9, fL: 0.5, fR: -0.5, head: s(t * 6) * 0.22, expr: 'normal'};
    default: return base;
  }
};
const Limb = ({p, ang, len, w, c, child}: any) => (
  <group position={p} rotation={[0, 0, ang]}>
    <mesh position={[0, -len / 2, 0]} castShadow>
      <boxGeometry args={[w, len, 0.07]} />
      <meshStandardMaterial color={c} roughness={0.85} />
    </mesh>
    <group position={[0, -len, 0]}>{child}</group>
  </group>
);
const Person = ({p, rotY = 0, s = 1, who = 'damar', act = 'idle', t = 0}: any) => {
  const pose = poseOf(act, t);
  const damar = who === 'damar';
  const coat = damar ? '#e07a2e' : '#1f8a7a';       // kemeja oranye / atasan teal
  const pants = damar ? '#6e5138' : '#7a4a8e';      // celana cokelat / rok ungu
  const torso = new THREE.Shape();
  torso.moveTo(-0.34, 0); torso.lineTo(0.34, 0); torso.lineTo(0.27, -0.78); torso.lineTo(-0.27, -0.78); torso.closePath();
  const skirt = new THREE.Shape();
  skirt.moveTo(-0.27, 0); skirt.lineTo(0.27, 0); skirt.lineTo(0.46, -0.62); skirt.lineTo(-0.46, -0.62); skirt.closePath();
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={[s * 1.18, s * 1.18, s * 1.18]}>
      <group position={[0, 1.55 + pose.bob, 0]} rotation={[0, 0, pose.lean]}>
        <Limb p={[-0.16, -0.72, -0.02]} ang={pose.lL} len={0.44} w={0.13} c={damar ? pants : '#14100c'}
          child={<Limb p={[0, 0, 0]} ang={pose.lL > 0 ? -pose.lL * 0.55 : 0.08} len={0.39} w={0.115} c={damar ? pants : '#14100c'}
            child={<Box p={[0.09, -0.03, 0]} s={[0.3, 0.1, 0.09]} c="#241a12" />} />} />
        <Limb p={[0.16, -0.72, 0.02]} ang={pose.lR} len={0.44} w={0.13} c={damar ? pants : '#14100c'}
          child={<Limb p={[0, 0, 0]} ang={pose.lR < 0 ? -pose.lR * 0.55 : 0.08} len={0.39} w={0.115} c={damar ? pants : '#14100c'}
            child={<Box p={[0.09, -0.03, 0]} s={[0.3, 0.1, 0.09]} c="#241a12" />} />} />
        {!damar && <mesh position={[0, -0.72, -0.01]}>
          <shapeGeometry args={[skirt]} /><meshStandardMaterial color={pants} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>}
        <mesh position={[0, 0.02, -0.025]} scale={[1.14, 1.07, 1]}>
          <shapeGeometry args={[torso]} /><meshBasicMaterial color="#14100c" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <shapeGeometry args={[torso]} /><meshStandardMaterial color={coat} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        {damar
          ? <Box p={[0, -0.38, 0.03]} s={[0.56, 0.12, 0.05]} c="#f7ead2" />
          : <Box p={[0, -0.42, 0.03]} s={[0.5, 0.5, 0.05]} c="#f2c14e" /> /* celemek kuning */}
        <Limb p={[-0.34, -0.08, -0.01]} ang={pose.aL} len={0.46} w={0.115} c="#14100c"
          child={<Limb p={[0, 0, 0]} ang={pose.fL} len={0.42} w={0.1} c="#14100c"
            child={<Sph p={[0, -0.04, 0]} r={0.1} c="#ffd9b3" s={[1, 1, 0.55]} />} />} />
        <Limb p={[0.34, -0.08, 0.03]} ang={pose.aR} len={0.46} w={0.115} c="#14100c"
          child={<Limb p={[0, 0, 0]} ang={pose.fR} len={0.42} w={0.1} c="#14100c"
            child={<Sph p={[0, -0.04, 0]} r={0.1} c="#ffd9b3" s={[1, 1, 0.55]} />} />} />
        <group position={[0, 0.42, 0.02]} rotation={[0, 0, pose.head]}>
          <mesh>
            <circleGeometry args={[0.4, 36]} />
            <meshStandardMaterial map={faceTex(pose.expr)} transparent roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
          {damar ? (<group position={[0, 0.3, 0.01]}> {/* topi anyaman lebar */}
            <Sph p={[0, 0.02, 0]} r={0.42} c="#d9b96a" s={[1.55, 0.16, 0.85]} />
            <Sph p={[0, 0.14, 0]} r={0.3} c="#c8a24a" s={[1.05, 0.72, 0.55]} />
          </group>) : (<group position={[0, 0.34, 0.01]}> {/* sanggul + pita merah */}
            <Sph p={[0, 0.08, -0.02]} r={0.34} c="#241a12" s={[1.08, 0.72, 0.5]} />
            <Sph p={[0.3, 0.3, 0.02]} r={0.17} c="#241a12" s={[1, 1, 0.6]} />
            <Box p={[0.3, 0.3, 0.1]} s={[0.3, 0.11, 0.06]} c="#d63a2e" rot={[0, 0, 0.5]} />
          </group>)}
        </group>
      </group>
    </group>
  );
};

// ---------- kamera ----------
const Cam = ({pos, look}: {pos: V3; look: V3}) => {
  const {camera} = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  return null;
};
const DAY = {sky: ['#7ec3e8', '#bfe3f2', '#fdf3d8'], ground: ['#8fbf7a', '#7ab068', '#a5d18e', '#6da35c']};
const DUSK = {sky: ['#5a5a9e', '#e8907a', '#ffd9a8'], ground: ['#7a8a5e', '#6a7a52', '#8a9a6a', '#5d6e46']};
const NIGHT = {sky: ['#2c3558', '#4a5578', '#8a7a8a'], ground: ['#4e5e4a', '#43523f', '#5a6c54', '#39463a']};

// siklus katup: terbuka menyembur -> tersentak tutup -> tekanan -> membuka lagi
const cycle = (lt: number, rate = 0.85) => {
  const u = (lt * rate) % 1;
  const valve = u < 0.52 ? 0 : u < 0.62 ? sm((u - 0.52) / 0.1) : u < 0.86 ? 1 : 1 - sm((u - 0.86) / 0.14);
  const press = u < 0.58 ? 0 : u < 0.7 ? sm((u - 0.58) / 0.12) : 1 - sm((u - 0.7) / 0.3);
  return {u, valve, press};
};

// ---------- 15 take ----------
function scene(take: number, lt: number, f: number): {cam: [V3, V3, V3, V3]; el: React.ReactNode} {
  switch (take) {
    case 0: { // tangki di atas bukit terisi, pipa naik dari pompa di bawah
      const c = cycle(lt);
      return {cam: [[5.4, 4.2, 13], [4.4, 3.9, 11.6], [-0.6, 2.6, 0], [-0.7, 2.6, 0]], el: (<>
        <Backdrop {...DAY} seed={1} /><Hill t={lt} />
        <Tank p={[2.5, 1.95, -1.8]} level={0.35 + f * 0.5} s={0.92} />
        <Pipe a={[-2.6, 1.0, 0.4]} b={[2.2, 5.4, -0.6]} r={0.13} />
        <Flow pts={[[-2.6, 1.0, 0.55], [2.2, 5.4, -0.45]]} t={lt} n={12} speed={0.3} />
        <Pump p={[-3.4, 0.15, 0.6]} valve={c.valve} press={c.press} t={lt} s={0.9} />
        <Person p={[0.4, 1.55, 2.2]} who="laras" act="pointUp" t={lt} s={1.12} />
        <Tree p={[-10, 0, -7]} s={1.6} /><Tree p={[11, 3.4, -8]} s={1.7} />
      </>)} ;
    }
    case 1: { // tanpa listrik tanpa bensin
      const c = cycle(lt);
      return {cam: [[-5.2, 2.8, 10], [-4.3, 2.6, 8.9], [0.7, 1.7, 0], [0.7, 1.7, 0]], el: (<>
        <Backdrop {...DAY} seed={2} /><Hill t={lt} />
        <Pump p={[1.8, 0.15, 0.4]} valve={c.valve} press={c.press} t={lt} s={1.15} />
        <Pipe a={[-6.5, 1.7, -0.4]} b={[1.2, 0.95, 0.2]} r={0.17} />
        <Person p={[-0.9, 0, 2.6]} who="damar" act={lt > 3.1 ? 'lookUp' : 'shrug'} t={lt} s={1.12} />
        <Board p={[5.9, 1.7, -4.6]} lines={['TANPA LISTRIK', 'TANPA BENSIN']} s={0.92} rotY={-0.16} />
        <Tree p={[-11, 0, -7]} s={1.5} />
      </>)} ;
    }
    case 2: { // dulu memikul ember naik jalan terjal
      const x1 = -4.5 + lt * 1.15, y1 = 0.25 + lt * 0.3;
      return {cam: [[6.4, 3.4, 12.5], [5.4, 3.2, 11.2], [-1.4, 2.0, 0], [-1.2, 2.0, 0]], el: (<>
        <Backdrop {...DAY} seed={3} /><Hill t={lt} />
        <Box p={[1.5, 1.32, 1.9]} s={[17, 0.16, 1.7]} c="#cbb894" rot={[0, 0, 0.21]} />
        <Person p={[x1, y1, 1.9]} who="laras" act="carry" t={lt} s={1.08} rotY={0.15} />
        <Bucket p={[x1 - 0.72, y1 + 0.95, 2.05]} rot={Math.sin(lt * 6.2) * 0.14} />
        <Bucket p={[x1 + 0.78, y1 + 0.95, 2.05]} rot={-Math.sin(lt * 6.2) * 0.14} />
        <Person p={[x1 - 3.1, y1 - 0.66, 1.2]} who="damar" act="carry" t={lt + 0.5} s={1.05} rotY={0.15} />
        <Bucket p={[x1 - 3.85, y1 + 0.3, 1.35]} rot={Math.sin(lt * 6.2 + 1) * 0.14} />
        <House p={[8.6, 3.15, -3.4]} s={1.05} />
        <Tree p={[-11, 0, -7]} s={1.6} /><Tree p={[12, 3.8, -8]} s={1.7} />
      </>)} ;
    }
    case 3: { // sungai di bawah, rumah+kebun di atas
      return {cam: [[0, 5.6, 18], [0, 5.0, 16.2], [0, 2.2, 0], [0, 2.2, 0]], el: (<>
        <Backdrop {...DAY} seed={4} /><Hill t={lt} />
        <House p={[6.2, 2.75, -3.6]} s={1.1} />
        <House p={[10.8, 3.75, -4.6]} s={0.95} wall="#f2e2c8" roof="#3f6d8e" />
        <Garden p={[7.6, 2.35, 1.6]} />
        <Person p={[3.2, 1.7, 2.8]} who="damar" act="pointR" t={lt} s={1.05} />
        <Person p={[-4.6, 0, 3.4]} who="laras" act="pointUp" t={lt} s={1.05} />
        <Board p={[-7.6, 0.1, -4.6]} lines={['SUNGAI DI BAWAH']} s={0.8} rotY={0.18} bg="#1f4d6e" />
        <Tree p={[-13, 0, -8]} s={1.8} /><Tree p={[14, 4.2, -9]} s={1.8} />
      </>)} ;
    }
    case 4: { // pipa panjang menurun dari sungai
      const on = sm(cl(lt / 1.1));
      return {cam: [[-7.5, 4.6, 13.5], [-5.8, 4.0, 12], [2.2, 1.6, 0], [2.4, 1.6, 0]], el: (<>
        <Backdrop {...DAY} seed={5} /><Hill t={lt} />
        <Pipe a={[-8.6, 2.5, -0.6]} b={[2.6, 0.95, 0.3]} r={0.2} />
        <Flow pts={[[-8.6, 2.5, -0.35], [2.6, 0.95, 0.55]]} t={lt} n={20} speed={0.32} on={on} r={0.12} />
        <Joint p={[-8.6, 2.5, -0.6]} r={0.3} /><Joint p={[2.6, 0.95, 0.3]} r={0.3} />
        <Box p={[-8.6, 1.15, -0.6]} s={[0.3, 2.3, 0.3]} c="#6e5138" />
        <Box p={[-3, 0.75, -0.15]} s={[0.3, 1.5, 0.3]} c="#6e5138" />
        <Pump p={[3.6, 0.15, 0.5]} valve={cycle(lt).valve} press={cycle(lt).press} t={lt} s={1.05} />
        <Person p={[-1.2, 0, 2.9]} who="damar" act="pointR" t={lt} s={1.12} />
        <Board p={[8.4, 1.9, -4.4]} lines={['POMPA', 'HIDRAM']} s={0.9} rotY={-0.18} />
      </>)} ;
    }
    case 5: { // air meluncur makin cepat keluar katup buang
      const c = cycle(lt, 0.55);
      return {cam: [[5.0, 2.4, 9.6], [4.2, 2.2, 8.6], [-0.8, 1.3, 0], [-0.8, 1.3, 0]], el: (<>
        <Backdrop {...DAY} seed={6} /><Hill t={lt} />
        <Pipe a={[-8.8, 2.7, -0.5]} b={[0.4, 0.95, 0.3]} r={0.21} />
        <Flow pts={[[-8.8, 2.7, -0.25], [0.4, 0.95, 0.55]]} t={lt} n={24} speed={0.16 + f * 0.5} r={0.13} />
        <Pump p={[1.5, 0.15, 0.5]} valve={0} press={0} t={lt} s={1.2} />
        <Person p={[-2.4, 0, 2.9]} who="laras" act="pointR" t={lt} s={1.1} />
        <Tree p={[10, 3.2, -8]} s={1.7} />
      </>)} ;
    }
    case 6: { // katup tersentak menutup sendiri (satu gerakan lambat)
      const valve = sm(cl((lt - 1.15) / 0.35)) * (lt > 2.55 ? 1 - sm(cl((lt - 2.55) / 0.4)) : 1);
      const press = lt > 1.5 && lt < 2.6 ? sm(cl((lt - 1.5) / 0.25)) * (1 - sm(cl((lt - 2.2) / 0.4))) : 0;
      return {cam: [[-4.4, 2.2, 8.8], [-3.7, 2.1, 7.9], [0.9, 1.5, 0], [0.9, 1.5, 0]], el: (<>
        <Backdrop {...DAY} seed={7} /><Hill t={lt} />
        <Pipe a={[-7.5, 2.4, -0.5]} b={[0.2, 0.95, 0.3]} r={0.21} />
        <Flow pts={[[-7.5, 2.4, -0.25], [0.2, 0.95, 0.55]]} t={lt} n={18} speed={0.55} on={1 - valve * 0.85} r={0.13} />
        <Pump p={[1.4, 0.15, 0.5]} valve={valve} press={press} t={lt} s={1.3} />
        <Person p={[-1.5, 0, 3.1]} who="damar" act={valve > 0.6 ? 'lookUp' : 'kneel'} t={lt} s={1.1} rotY={0.3} />
        <Board p={[7.2, 1.8, -4.2]} lines={['KATUP', 'BUANG']} s={0.85} rotY={-0.16} bg="#6e2e1f" />
      </>)} ;
    }
    case 7: { // BRAK hantaman tekanan
      const c = cycle(lt, 0.7);
      return {cam: [[4.8, 2.6, 9.8], [4.0, 2.4, 8.8], [-0.7, 1.5, 0], [-0.7, 1.5, 0]], el: (<>
        <Backdrop {...DAY} seed={8} /><Hill t={lt} />
        <Pipe a={[-8.2, 2.6, -0.5]} b={[0.3, 0.95, 0.3]} r={0.22} />
        <Pump p={[1.5, 0.15, 0.5]} valve={c.valve} press={Math.max(c.press, 0.35)} t={lt} s={1.35} />
        <Person p={[-2.2, 0, 3.0]} who="laras" act="shrug" t={lt} s={1.12} />
        <Board p={[6.9, 1.9, -4.0]} lines={['BRAK!']} s={0.95} rotY={-0.15} bg="#8e2e1f" />
        <Tree p={[-11, 0, -7]} s={1.6} />
      </>)} ;
    }
    case 8: { // katup kedua terbuka, sebagian kecil air naik
      const c = cycle(lt);
      return {cam: [[6.0, 3.8, 12], [5.0, 3.5, 10.8], [-1.2, 2.4, 0], [-1.2, 2.4, 0]], el: (<>
        <Backdrop {...DAY} seed={9} /><Hill t={lt} />
        <Pump p={[-3.2, 0.15, 0.6]} valve={c.valve} press={c.press} t={lt} s={1.1} />
        <Pipe a={[-2.4, 1.6, 0.4]} b={[3.6, 6.0, -0.8]} r={0.13} />
        <Flow pts={[[-2.4, 1.6, 0.6], [3.6, 6.0, -0.6]]} t={lt} n={10} speed={0.34} r={0.12} />
        <Tank p={[4.6, 2.5, -1.6]} level={0.55} s={0.92} />
        <Person p={[-0.6, 0.9, 2.8]} who="damar" act="pointUp" t={lt} s={1.1} />
        <Tree p={[11, 3.6, -8]} s={1.7} />
      </>)} ;
    }
    case 9: { // tabung udara memampatkan lalu mendorong rata
      const c = cycle(lt, 0.8);
      return {cam: [[-4.6, 2.9, 9.2], [-3.9, 2.7, 8.3], [0.9, 2.1, 0], [0.9, 2.1, 0]], el: (<>
        <Backdrop {...DAY} seed={10} /><Hill t={lt} />
        <Pipe a={[-7.6, 2.5, -0.5]} b={[0.2, 0.95, 0.3]} r={0.21} />
        <Pump p={[1.4, 0.15, 0.5]} valve={c.valve} press={c.press} t={lt} s={1.45} />
        <Pipe a={[2.4, 2.6, 0.3]} b={[7.5, 5.2, -0.8]} r={0.13} />
        <Flow pts={[[2.4, 2.6, 0.5], [7.5, 5.2, -0.6]]} t={lt} n={9} speed={0.3} r={0.11} />
        <Person p={[-1.8, 0, 3.2]} who="laras" act="pointR" t={lt} s={1.1} />
        <Board p={[7.6, 2.0, -4.4]} lines={['TABUNG', 'UDARA']} s={0.85} rotY={-0.16} bg="#1f4d6e" />
      </>)} ;
    }
    case 10: { // air buangan kembali ke sungai, katup membuka lagi
      const c = cycle(lt, 0.75);
      return {cam: [[5.6, 3.0, 11.5], [4.7, 2.8, 10.4], [-1.6, 1.4, 0], [-1.6, 1.4, 0]], el: (<>
        <Backdrop {...DAY} seed={11} /><Hill t={lt} />
        <Pipe a={[3.5, 2.2, -0.6]} b={[-0.2, 0.95, 0.3]} r={0.2} />
        <Pump p={[0.9, 0.15, 0.5]} valve={c.valve} press={c.press} t={lt} s={1.2} />
        <Flow pts={[[0.3, 1.9, 0.7], [-1.6, 0.5, 1.2], [-4.2, 0.28, 1.5]]} t={lt} n={14} speed={0.4} on={1 - c.valve} r={0.12} />
        <Person p={[3.4, 0.7, 2.9]} who="damar" act="pointR" t={lt} s={1.1} rotY={-0.4} />
        <Tree p={[11, 3.4, -8]} s={1.6} />
      </>)} ;
    }
    case 11: { // siklus puluhan kali semenit, siang ke malam
      const c = cycle(lt, 1.5);
      const night = f > 0.55;
      return {cam: [[-5.6, 3.0, 10.5], [-4.7, 2.8, 9.5], [0.8, 1.8, 0], [0.8, 1.8, 0]], el: (<>
        <Backdrop {...(night ? NIGHT : DUSK)} seed={12} dusk={!night} sun={!night} /><Hill t={lt} dusk />
        {night && <Sph p={[-10, 9.5, -30]} r={1.5} c="#f2ecd8" e="#e8e0c0" ei={0.7} s={[1, 1, 0.3]} />}
        <Pipe a={[-7.8, 2.6, -0.5]} b={[0.3, 0.95, 0.3]} r={0.21} />
        <Pump p={[1.5, 0.15, 0.5]} valve={c.valve} press={c.press} t={lt} s={1.3} />
        <Pipe a={[2.3, 2.2, 0.3]} b={[7.6, 5.4, -0.9]} r={0.13} />
        <Flow pts={[[2.3, 2.2, 0.5], [7.6, 5.4, -0.7]]} t={lt} n={10} speed={0.38} r={0.11} />
        <Board p={[7.4, 2.1, -4.4]} lines={['PULUHAN KALI', 'SEMENIT']} s={0.88} rotY={-0.16} />
        <House p={[10.5, 3.6, -4.2]} s={0.9} />
      </>)} ;
    }
    case 12: { // sebagian besar terbuang, yang naik jauh di atas sungai
      const c = cycle(lt);
      return {cam: [[0, 5.8, 18.5], [0, 5.2, 16.6], [0, 2.4, 0], [0, 2.4, 0]], el: (<>
        <Backdrop {...DAY} seed={13} /><Hill t={lt} />
        <Pump p={[-3.6, 0.15, 0.6]} valve={c.valve} press={c.press} t={lt} s={1.05} />
        <Pipe a={[-8.8, 2.6, -0.6]} b={[-4.4, 0.95, 0.3]} r={0.2} />
        <Flow pts={[[-4.2, 1.9, 0.8], [-6.2, 0.4, 1.4], [-8.6, 0.28, 1.6]]} t={lt} n={18} speed={0.42} on={1 - c.valve} r={0.13} />
        <Pipe a={[-2.8, 1.7, 0.4]} b={[4.2, 6.2, -0.8]} r={0.12} />
        <Flow pts={[[-2.8, 1.7, 0.6], [4.2, 6.2, -0.6]]} t={lt} n={8} speed={0.3} r={0.1} />
        <Tank p={[5.4, 2.7, -1.7]} level={0.8} s={0.95} />
        <Person p={[0.2, 1.15, 3.0]} who="laras" act="pointUp" t={lt} s={1.08} />
        <Person p={[-6.4, 0, 3.4]} who="damar" act="pointR" t={lt} s={1.05} />
      </>)} ;
    }
    case 13: { // bukan menciptakan tenaga
      const c = cycle(lt);
      return {cam: [[5.2, 2.9, 10.5], [4.4, 2.7, 9.5], [-0.8, 1.8, 0], [-0.8, 1.8, 0]], el: (<>
        <Backdrop {...DAY} seed={14} /><Hill t={lt} />
        <Pump p={[2.0, 0.15, 0.4]} valve={c.valve} press={c.press} t={lt} s={1.15} />
        <Pipe a={[-6.8, 2.4, -0.5]} b={[1.2, 0.95, 0.2]} r={0.2} />
        <Person p={[-1.4, 0, 2.9]} who="damar" act="no" t={lt} s={1.14} />
        <Person p={[4.6, 0.55, 2.7]} who="laras" act="shrug" t={lt} s={1.08} />
        <Board p={[-6.2, 0.6, -4.4]} lines={['BUKAN TENAGA', 'GRATIS']} s={0.88} rotY={0.18} bg="#6e2e1f" />
      </>)} ;
    }
    default: { // 14 penutup senja: tangki penuh, kebun disiram
      const c = cycle(lt);
      return {cam: [[7.2, 4.6, 15.5], [5.6, 4.0, 13.4], [-1.2, 2.4, 0], [-1.4, 2.4, 0]], el: (<>
        <Backdrop {...DUSK} seed={15} dusk /><Hill t={lt} dusk />
        <Pump p={[-4.6, 0.15, 0.6]} valve={c.valve} press={c.press} t={lt} s={1.0} />
        <Pipe a={[-3.8, 1.7, 0.4]} b={[2.6, 5.8, -0.8]} r={0.12} />
        <Flow pts={[[-3.8, 1.7, 0.6], [2.6, 5.8, -0.6]]} t={lt} n={10} speed={0.32} r={0.11} />
        <Tank p={[2.9, 2.15, -1.9]} level={0.92} s={0.92} />
        <Garden p={[6.4, 2.2, 2.2]} />
        <Spray p={[5.1, 3.1, 0.6]} t={lt} power={1.5} dir={1} n={26} />
        <House p={[10.6, 3.7, -4.4]} s={0.95} />
        <Board p={[-5.4, 0.4, -4.8]} lines={['POMPA HIDRAM']} s={0.95} rotY={0.16} />
        <Person p={[-1.8, 0.95, 3.2]} who="damar" act="wave" t={lt} s={1.12} />
        <Person p={[0.1, 1.25, 3.4]} who="laras" act="celebrate" t={lt} s={1.1} />
        <Tree p={[13, 4.4, -9]} s={1.8} c="#4e6e52" />
      </>)} ;
    }
  }
}

const Scene = ({take, lt, f}: {take: number; lt: number; f: number}) => {
  const {cam, el} = scene(take, lt, f);
  const e = sm(f);
  const look = l3(cam[2], cam[3], e); const raw = l3(cam[0], cam[1], e);
  const pos: V3 = [look[0] + (raw[0] - look[0]) * 1.3, look[1] + (raw[1] - look[1]) * 1.25 + 0.35, look[2] + (raw[2] - look[2]) * 1.3];
  const night = take === 11 && f > 0.55, dusk = take === 14 || (take === 11 && f <= 0.55);
  return (<>
    <Cam pos={pos} look={look} />
    <hemisphereLight args={[night ? '#8a97c4' : '#cfe8ff', night ? '#3a4438' : '#8a9a6a', night ? 0.85 : 1.05]} />
    <directionalLight position={dusk ? [-14, 9, 12] : [12, 18, 14]} intensity={night ? 0.7 : 2.1}
      color={dusk ? '#ffb37a' : '#fff2d8'} castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-22} shadow-camera-right={22}
      shadow-camera-top={22} shadow-camera-bottom={-22} shadow-bias={-0.0004} />
    <fog attach="fog" args={[night ? '#3c4464' : dusk ? '#e8b090' : '#cfe4ee', 34, 78]} />
    {el}
  </>);
};

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  let take = TAKES.findIndex((a, i) => i < 15 && t >= a && t < TAKES[i + 1]);
  if (take < 0) take = 14;
  const lt = t - TAKES[take];
  const f = cl(lt / Math.max(0.01, TAKES[take + 1] - TAKES[take]));
  const cap = CAPS.find(([, a, b]) => t >= a && t < b + 0.12);
  const capK = cap ? cl((t - cap[1]) / 0.14) : 0;
  return (
    <AbsoluteFill style={{backgroundColor: '#10141c'}}>
      <Audio src={staticFile('audio-mix.wav')} />
      <ThreeCanvas width={width} height={height} camera={{fov: 50, near: 0.1, far: 220, position: [0, 3, 12]}}
        gl={{antialias: true}} shadows>
        <Scene take={take} lt={lt} f={f} />
      </ThreeCanvas>
      <AbsoluteFill style={{pointerEvents: 'none',
        background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 58%, rgba(20,14,8,0.28) 100%)'}} />
      {cap && (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: '7.5%', display: 'flex',
          justifyContent: 'center', padding: '0 6%'}}>
          <div style={{
            fontFamily: "'Archivo Black', sans-serif", fontSize: width * 0.062, lineHeight: 1.12,
            color: '#ffffff', textAlign: 'center', letterSpacing: 0.5,
            WebkitTextStroke: `${Math.max(2, width * 0.004)}px #14100c`,
            textShadow: '0 4px 0 rgba(20,16,12,0.85), 0 8px 22px rgba(0,0,0,0.45)',
            transform: `scale(${0.92 + 0.08 * sm(capK)})`, opacity: 0.35 + 0.65 * capK,
          }}>{cap[0]}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};
