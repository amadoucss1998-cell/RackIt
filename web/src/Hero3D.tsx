// The 3D Liberian price tag, same scene as the app's hero.html (three.js).
import { useEffect, useRef } from "react";
import * as THREE from "three";

function starShape(o: number, n: number) {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 === 0 ? o : n;
    const a = Math.PI / 2 + (k * Math.PI) / 5;
    if (k === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

function tagShape() {
  const s = new THREE.Shape();
  const r = 0.35, x0 = -1.15, x1 = 2.0, y = 1.0;
  s.moveTo(-2.3, 0);
  s.lineTo(x0, y);
  s.lineTo(x1 - r, y);
  s.quadraticCurveTo(x1, y, x1, y - r);
  s.lineTo(x1, -y + r);
  s.quadraticCurveTo(x1, -y, x1 - r, -y);
  s.lineTo(x0, -y);
  s.lineTo(-2.3, 0);
  const hole = new THREE.Path();
  hole.absarc(-1.35, 0, 0.24, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(225,29,60,0.75)");
  grd.addColorStop(0.4, "rgba(29,78,216,0.45)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export default function Hero3D({ style, scale = 0.85 }: { style?: React.CSSProperties; scale?: number }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // no WebGL: the hero just shows its gradient
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 10);
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(3, 4, 6);
    scene.add(key);
    const l1 = new THREE.PointLight(0x2f6bff, 60, 30);
    l1.position.set(-5, 2, 4);
    scene.add(l1);
    const l2 = new THREE.PointLight(0xff2b4a, 50, 30);
    l2.position.set(5, -3, 4);
    scene.add(l2);

    const group = new THREE.Group();
    scene.add(group);
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

    const tagGeo = track(new THREE.ExtrudeGeometry(tagShape(), { depth: 0.28, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 5 }));
    tagGeo.center();
    group.add(new THREE.Mesh(tagGeo, track(new THREE.MeshPhysicalMaterial({ color: 0xd7193a, metalness: 0.15, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }))));

    const stripeMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
    const stripeGeo = track(new THREE.BoxGeometry(2.25, 0.12, 0.05));
    for (let i = 0; i < 3; i++) {
      const st = new THREE.Mesh(stripeGeo, stripeMat);
      st.position.set(0.85, -0.55 + i * 0.32, 0.25);
      group.add(st);
    }
    const canton = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.95, 0.06)), track(new THREE.MeshStandardMaterial({ color: 0x002868, roughness: 0.35 })));
    canton.position.set(-0.35, 0.28, 0.26);
    group.add(canton);
    const star = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(starShape(0.32, 0.13), { depth: 0.06, bevelEnabled: false })),
      track(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })),
    );
    star.position.set(-0.35, 0.28, 0.29);
    group.add(star);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.5, 0, 0), new THREE.Vector3(-2.2, 0.5, 0.2), new THREE.Vector3(-2.9, 1.3, -0.1), new THREE.Vector3(-3.3, 2.2, 0),
    ]);
    group.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 40, 0.035, 8, false)), track(new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.6 }))));

    const glowTex = track(glowTexture());
    const glow = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    glow.scale.set(9, 9, 1);
    glow.position.z = -1.5;
    scene.add(glow);

    const palette = [0xffffff, 0x1d4ed8, 0xe11d3c, 0xffffff, 0x3b6bff, 0xff4d63];
    const items: { m: THREE.Mesh; r: number; speed: number; phase: number; tilt: number }[] = [];
    for (let j = 0; j < 6; j++) {
      const geo = j % 3 === 0 ? new THREE.BoxGeometry(0.42, 0.42, 0.42) : j % 3 === 1 ? new THREE.TorusGeometry(0.22, 0.08, 12, 24) : new THREE.IcosahedronGeometry(0.22, 1);
      track(geo);
      const m = new THREE.Mesh(geo, track(new THREE.MeshStandardMaterial({ color: palette[j], roughness: 0.35, metalness: 0.2, emissive: palette[j], emissiveIntensity: 0.15 })));
      items.push({ m, r: 3.0 + Math.random() * 0.7, speed: 0.35 + Math.random() * 0.4, phase: (j * Math.PI * 2) / 6, tilt: Math.random() - 0.5 });
      scene.add(m);
    }

    const N = 360, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const pc = [new THREE.Color(0xe11d3c), new THREE.Color(0xffffff), new THREE.Color(0x3b6bff)];
    for (let p = 0; p < N; p++) {
      const rad = 3.5 + Math.random() * 5, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos[p * 3] = rad * Math.sin(ph) * Math.cos(th);
      pos[p * 3 + 1] = rad * Math.sin(ph) * Math.sin(th) * 0.6;
      pos[p * 3 + 2] = rad * Math.cos(ph) - 2;
      const cc = pc[p % 3];
      col[p * 3] = cc.r; col[p * 3 + 1] = cc.g; col[p * 3 + 2] = cc.b;
    }
    const pg = track(new THREE.BufferGeometry());
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pg.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(pg, track(new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })));
    scene.add(points);

    // drag to spin (horizontal), let vertical drags scroll the page
    let dragging = false, lastX = 0, lastY = 0, velX = 0.01, velY = 0;
    const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; lastY = e.clientY; };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      velX = (e.clientX - lastX) * 0.006; velY = (e.clientY - lastY) * 0.004;
      group.rotation.y += velX; group.rotation.x += velY;
      lastX = e.clientX; lastY = e.clientY;
    };
    const up = () => { dragging = false; };
    renderer.domElement.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);

    const clock = new THREE.Clock();
    let intro = 0, raf = 0;
    group.rotation.z = -0.25;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const t = clock.getElapsedTime();
      intro = Math.min(1, intro + 0.02);
      const e = 1 - Math.pow(1 - intro, 3);
      group.scale.setScalar(scale * (0.2 + 0.8 * e));
      if (!dragging) {
        velX += (0.01 - velX) * 0.02; velY *= 0.95;
        group.rotation.y += velX;
        group.rotation.x += velY + (Math.sin(t * 0.7) * 0.18 - group.rotation.x) * 0.02;
      }
      group.position.y = Math.sin(t * 1.1) * 0.18;
      (glow.material as THREE.SpriteMaterial).opacity = 0.7 + Math.sin(t * 2) * 0.2;
      for (const it of items) {
        const a = it.phase + t * it.speed;
        it.m.position.set(Math.cos(a) * it.r, Math.sin(a) * it.r * 0.32 + it.tilt * 0.6, Math.sin(a) * it.r * 0.5);
        it.m.rotation.x += 0.02; it.m.rotation.y += 0.025;
      }
      points.rotation.y = t * 0.03;
      l1.position.x = Math.cos(t * 0.6) * 5;
      l2.position.y = Math.sin(t * 0.5) * 4;
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [scale]);

  return <div ref={host} style={{ width: "100%", height: "100%", ...style }} aria-hidden="true" />;
}
