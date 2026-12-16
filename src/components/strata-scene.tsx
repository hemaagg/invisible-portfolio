"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Edges } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import type { Mesh } from "three";
import type { Column, Layer } from "./strata";

const H = 4.2, W = 1.5, D = 1.5, GAP = 0.9;

function Slab({ layer, x, y, h, dim, lifted, onSelect }: { layer: Layer; x: number; y: number; h: number; dim: boolean; lifted: boolean; onSelect?: (k: string) => void }) {
  const ref = useRef<Mesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const reduced = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  useEffect(() => invalidate(), [h, y, x, dim, lifted, invalidate]);
  useFrame(() => {
    const m = ref.current; if (!m) return;
    const tz = lifted ? 0.55 : 0, k = reduced ? 1 : 0.16;
    const dz = tz - m.position.z, dy = y - m.position.y, ds = h - m.scale.y;
    m.position.z += dz * k; m.position.y += dy * k; m.scale.y += ds * k; m.position.x = x;
    if (Math.abs(dz) + Math.abs(dy) + Math.abs(ds) > 0.002) invalidate();
  });
  return (
    <mesh ref={ref} position={[x, y, 0]} scale={[1, h, 1]} castShadow
      onClick={(e) => { e.stopPropagation(); onSelect?.(layer.key); }}>
      <boxGeometry args={[W, 1, D]} />
      <meshStandardMaterial color={layer.color} roughness={0.92} transparent opacity={dim ? 0.42 : 1} />
      <Edges color="#302A24" transparent opacity={0.25} />
    </mesh>
  );
}

function Rig() {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    const narrow = size.width < 520;
    camera.position.set(4.6, 4.2, narrow ? 10.5 : 7.4);
    camera.lookAt(0, 1.8, 0);
    invalidate();
  }, [camera, size, invalidate]);
  return null;
}

export default function Scene({ columns, selected, onSelect }: { columns: Column[]; selected?: string | null; onSelect?: (k: string) => void }) {
  const max = Math.max(1, ...columns.map((c) => c.layers.reduce((s, l) => s + l.value, 0)));
  const span = (columns.length - 1) * (W + GAP);
  return (
    <Canvas frameloop="demand" dpr={[1, 1.75]} shadows camera={{ fov: 34 }} aria-hidden="true">
      <Rig />
      <ambientLight intensity={1.5} />
      <directionalLight position={[5, 9, 6]} intensity={2.1} castShadow />
      {columns.map((c, ci) => {
        let acc = 0;
        // Layers are listed top-down, so stack them from the last one upward.
        return [...c.layers].reverse().filter((l) => l.value > 0).map((l) => {
          const h = Math.max(0.04, (l.value / max) * H);
          const y = acc + h / 2; acc += h;
          return <Slab key={c.title + l.key} layer={l} x={ci * (W + GAP) - span / 2} y={y} h={h}
            dim={!!selected && selected !== l.key} lifted={selected === l.key} onSelect={onSelect} />;
        });
      })}
      <ContactShadows position={[0, -0.01, 0]} opacity={0.28} scale={12} blur={2.4} far={5} color="#302A24" frames={1} />
    </Canvas>
  );
}
