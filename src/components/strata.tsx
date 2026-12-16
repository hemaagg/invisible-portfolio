"use client";
/**
 * The core sample: a household balance sheet drawn as layers of ground.
 * Layer height is proportional to value. Uses WebGL when available and falls back to flat bars.
 */
import dynamic from "next/dynamic";
import { Component, useEffect, useState } from "react";
import { inr, pct } from "@/lib/format";

export interface Layer { key: string; label: string; value: number; color: string }
export interface Column { title: string; layers: Layer[] }

export const TIER_COLORS = { 1: "#263D32", 2: "#69765A", 3: "#A5AD93", 4: "#B4A38C" } as const;
export const DEBT_COLORS = ["#B8795B", "#84482E"];
export const NET_COLOR = "#D7CDBE";

const Scene = dynamic(() => import("./strata-scene"), { ssr: false, loading: () => <div className="grid h-full place-items-center text-sm text-olive-ink">Drawing…</div> });

class Boundary extends Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Flat({ columns, selected, onSelect }: Props) {
  return (
    <div className="flex h-full items-end justify-center gap-6 p-6" aria-hidden="true">
      {columns.map((c) => {
        const total = c.layers.reduce((s, l) => s + l.value, 0);
        const max = Math.max(...columns.map((x) => x.layers.reduce((s, l) => s + l.value, 0)));
        return (
          <div key={c.title} className="flex h-full w-28 flex-col justify-end text-center">
            <div className="flex flex-col-reverse" style={{ height: `${max ? (total / max) * 88 : 0}%` }}>
              {c.layers.filter((l) => l.value > 0).map((l) => (
                <button key={l.key} tabIndex={-1} onClick={() => onSelect?.(l.key)} title={l.label}
                  style={{ flexGrow: l.value, background: l.color, opacity: selected && selected !== l.key ? 0.45 : 1 }} />
              ))}
            </div>
            <span className="mt-2 text-xs">{c.title}</span>
          </div>
        );
      })}
    </div>
  );
}

interface Props { columns: Column[]; selected?: string | null; onSelect?: (key: string) => void }

export function Strata(props: Props & { className?: string; description: string }) {
  const [mode, setMode] = useState<"pending" | "3d" | "flat">("pending");
  const [want3d, setWant3d] = useState(true);
  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      setMode(c.getContext("webgl2") || c.getContext("webgl") ? "3d" : "flat");
    } catch { setMode("flat"); }
  }, []);
  const flat = <Flat {...props} />;
  return (
    <figure className={props.className}>
      <div className="relative h-72 overflow-hidden bg-cream md:h-[26rem]" role="img" aria-label={props.description}>
        {mode === "pending" ? null : mode === "3d" && want3d ? <Boundary fallback={flat}><Scene {...props} /></Boundary> : flat}
      </div>
      {mode === "3d" && <button className="link mt-2 min-h-11 text-xs" onClick={() => setWant3d(!want3d)}>{want3d ? "Show as a flat chart" : "Show in 3D"}</button>}
    </figure>
  );
}

/** Text twin of the drawing: keyboard-operable, readable without WebGL or colour. */
export function LayerList({ columns, selected, onSelect }: Props) {
  return (
    <div className="space-y-6">
      {columns.map((c) => {
        const total = c.layers.reduce((s, l) => s + l.value, 0);
        return (
          <div key={c.title}>
            <h3 className="text-lg">{c.title}</h3>
            <ul className="mt-2 divide-y divide-stone border-y border-stone">
              {c.layers.filter((l) => l.value > 0).map((l) => (
                <li key={l.key}>
                  <button aria-pressed={selected === l.key} onClick={() => onSelect?.(l.key)}
                    className={`flex min-h-11 w-full items-center gap-3 px-2 text-left text-sm ${selected === l.key ? "bg-cream" : "hover:bg-cream/60"}`}>
                    <span className="size-4 shrink-0 border border-espresso/20" style={{ background: l.color }} />
                    <span className="flex-1">{l.label}</span>
                    <span className="num">{inr(l.value)}</span>
                    <span className="num w-14 text-right text-olive-ink">{total ? pct(l.value / total) : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
