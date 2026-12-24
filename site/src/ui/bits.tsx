"use client";

import { useState, type ReactNode } from "react";

import { BATCHES, type Batch } from "@/lib/risk";

export function Picker({ batch, onPick, label = "Applicants" }: { batch: Batch; onPick: (b: Batch) => void; label?: string }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {BATCHES.map((b) => <button key={b.key} type="button" aria-pressed={b.key === batch.key} onClick={() => onPick(b)}>{b.name}</button>)}
    </div>
  );
}

const panel = (el: Element) => el.closest(".panel")!.getBoundingClientRect();

/** A tooltip that follows the pointer and also opens on keyboard focus. */
export function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; flip: boolean; body: ReactNode } | null>(null);
  const show = (body: ReactNode) => ({
    tabIndex: 0,
    onPointerMove: (e: React.PointerEvent) => { const r = panel(e.currentTarget); setTip({ x: e.clientX - r.left, y: e.clientY - r.top, flip: e.clientX - r.left > r.width - 240, body }); },
    onPointerLeave: () => setTip(null),
    onFocus: (e: React.FocusEvent) => { const r = panel(e.currentTarget), t = e.currentTarget.getBoundingClientRect(); setTip({ x: Math.min(t.left - r.left + 40, r.width - 60), y: t.bottom - r.top - 8, flip: false, body }); },
    onBlur: () => setTip(null),
  });
  const node = tip ? <div className="tip" role="status" data-flip={tip.flip || undefined} style={{ left: tip.x, top: tip.y }}>{tip.body}</div> : null;
  return { show, node };
}
