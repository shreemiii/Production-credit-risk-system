"use client";

import { useState } from "react";

import { TEAM_RULES, judge, type Rules } from "@/lib/risk";

const DIALS: { key: keyof Rules; name: string; min: number; max: number; step: number; show: (v: number) => string }[] = [
  { key: "allowedFailures", name: "Failed behavior tests allowed", min: 0, max: 3, step: 1, show: (v) => String(v) },
  { key: "minAuc", name: "Lowest ranking score allowed", min: 0.6, max: 0.8, step: 0.01, show: (v) => v.toFixed(2) },
  { key: "maxCost", name: "Highest cost allowed", min: 0.4, max: 0.9, step: 0.01, show: (v) => v.toFixed(2) },
  { key: "maxDrop", name: "Drop in ranking score allowed", min: 0, max: 0.05, step: 0.005, show: (v) => v.toFixed(3) },
  { key: "maxIncrease", name: "Extra cost on recent applicants allowed", min: -0.06, max: 0.06, step: 0.01, show: (v) => v.toFixed(2) },
];

export function GateLab() {
  const [rules, setRules] = useState(TEAM_RULES);
  const { checks, promote } = judge(rules);
  const changed = DIALS.some((d) => rules[d.key] !== TEAM_RULES[d.key]);
  return (
    <div className="gate" data-open={promote || undefined}>
      <form className="dials" onSubmit={(e) => e.preventDefault()}>
        {DIALS.map((d) => (
          <label key={d.key}>
            <span>{d.name}<output>{d.show(rules[d.key])}</output></span>
            <input type="range" min={d.min} max={d.max} step={d.step} value={rules[d.key]} onChange={(e) => setRules({ ...rules, [d.key]: Number(e.target.value) })} />
          </label>
        ))}
        <button type="button" className="button" disabled={!changed} onClick={() => setRules(TEAM_RULES)}>Use the team’s rules</button>
      </form>
      <div className="arch" aria-hidden="true">
        <svg viewBox="0 0 300 360">
          <defs>
            <linearGradient id="metal" x1="0" x2="1"><stop offset="0" stopColor="#a86a1f" /><stop offset=".3" stopColor="#ffe3a8" /><stop offset=".55" stopColor="#d18d35" /><stop offset=".8" stopColor="#ffe9bd" /><stop offset="1" stopColor="#97591a" /></linearGradient>
            <radialGradient id="light" cx=".5" cy=".72" r=".75"><stop offset="0" stopColor="#ffd58a" /><stop offset=".55" stopColor="#c8701f" /><stop offset="1" stopColor="#4a1f07" /></radialGradient>
            <clipPath id="opening"><path d="M62 330V150a88 88 0 0 1 176 0v180Z" /></clipPath>
          </defs>
          <g clipPath="url(#opening)">
            <rect x="55" y="50" width="190" height="290" fill="url(#light)" />
            {[0, 1, 2, 3].map((i) => <ellipse key={i} cx="150" cy="330" rx={30 + i * 34} ry={14 + i * 13} fill="none" stroke="#ffe3a8" opacity={0.5 - i * 0.1} />)}
            <g className="door is-left"><path d="M62 340V50h88v290Z" /><path d="M76 320V160a74 74 0 0 1 60-72v232Z" className="inlay" /><circle cx="138" cy="225" r="5" className="knob" /></g>
            <g className="door is-right"><path d="M150 340V50h88v290Z" /><path d="M224 320V160a74 74 0 0 0-60-72v232Z" className="inlay" /><circle cx="162" cy="225" r="5" className="knob" /></g>
          </g>
          <path d="M55 334V150a95 95 0 0 1 190 0v184" fill="none" stroke="url(#metal)" strokeWidth="13" />
          <path d="M36 334V150a114 114 0 0 1 228 0v184" fill="none" stroke="url(#metal)" strokeWidth="2.500" />
          <path d="M22 340h256" stroke="url(#metal)" strokeWidth="9" strokeLinecap="round" />
        </svg>
      </div>
      <div className="ruling">
        <p className="ruling-word" role="status">{promote ? "New model goes live" : "Old model stays"}</p>
        <ul>
          {checks.map((c) => (
            <li key={c.key} data-pass={c.pass || undefined}>
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">{c.pass ? <path d="m4 10.500 4 4 8-9" /> : <path d="m5 5 10 10M15 5 5 15" />}</svg>
              <div><b>{c.name}</b><span>{c.pass ? "Passed. " : "Failed. "}{c.detail}</span></div>
            </li>
          ))}
        </ul>
        <p className="note">{changed ? "You changed the rules. The team’s own rules kept the old model." : "These are the team’s real rules. One failed test was enough to keep the old model."}</p>
      </div>
    </div>
  );
}
