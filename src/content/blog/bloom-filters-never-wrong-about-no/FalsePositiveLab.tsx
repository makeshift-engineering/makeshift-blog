import React, { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import InteractiveWrapper from "../../../components/interactive/InteractiveWrapper";

const SIZES = [64, 128, 256, 512, 1024];
const K_RANGE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const btn = (primary = false): CSSProperties => ({
  fontFamily: "var(--font-mono)",
  fontSize: "0.75rem",
  padding: "0.35rem 0.7rem",
  borderRadius: "var(--radius-sm)",
  border: `1px solid ${primary ? "var(--accent)" : "var(--border-3)"}`,
  background: primary ? "var(--accent-subtle)" : "var(--bg-2)",
  color: primary ? "var(--accent)" : "var(--fg-1)",
  cursor: "pointer",
});

function theoreticalFpr(m: number, n: number, k: number): number {
  return Math.pow(1 - Math.exp((-k * n) / m), k);
}

function simulateFpr(m: number, n: number, k: number, queries = 1000): number {
  const bits = new Uint8Array(m);
  for (let i = 0; i < n; i++) {
    // Fast deterministic-ish per-trial hash spread via LCG/mix
    let h1 = Math.imul(i + 1, 2654435761) >>> 0;
    let h2 = (Math.imul(i + 1, 2246822519) | 1) >>> 0;
    for (let j = 0; j < k; j++) {
      bits[((h1 + Math.imul(j, h2)) >>> 0) % m] = 1;
    }
  }
  let fp = 0;
  for (let q = 0; q < queries; q++) {
    const keyId = n + 10000 + q;
    const h1 = Math.imul(keyId, 2654435761) >>> 0;
    const h2 = (Math.imul(keyId, 2246822519) | 1) >>> 0;
    let hit = true;
    for (let j = 0; j < k; j++) {
      if (bits[((h1 + Math.imul(j, h2)) >>> 0) % m] === 0) {
        hit = false;
        break;
      }
    }
    if (hit) fp++;
  }
  return fp / queries;
}

function Lab() {
  const [m, setM] = useState(256);
  const [n, setN] = useState(40);
  const [k, setK] = useState(4);
  const [empirical, setEmpirical] = useState<number | null>(null);

  useEffect(() => {
    setEmpirical(simulateFpr(m, n, k));
  }, [m, n, k]);

  const theory = theoreticalFpr(m, n, k);
  const optimalK = Math.max(1, Math.round((m / n) * Math.LN2));
  const curve = K_RANGE.map((kk) => ({
    k: kk,
    rate: theoreticalFpr(m, n, kk),
  }));

  const W = 540;
  const H = 190;
  const PAD_L = 42;
  const PAD_R = 16;
  const PAD_T = 18;
  const PAD_B = 28;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const xOf = (kk: number) =>
    PAD_L + ((kk - 1) / (K_RANGE.length - 1)) * plotW;
  const yOf = (rate: number) => PAD_T + (1 - Math.min(1, rate)) * plotH;

  const pathD = curve
    .map(
      (pt, i) =>
        `${i === 0 ? "M" : "L"} ${xOf(pt.k).toFixed(1)} ${yOf(pt.rate).toFixed(1)}`
    )
    .join(" ");

  const optClamped = Math.min(12, Math.max(1, optimalK));
  const curPt = curve[k - 1];

  return (
    <div style={{ fontFamily: "var(--font-body)" }}>
      {/* Size buttons */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.45rem",
          alignItems: "center",
          marginBottom: "0.9rem",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            color: "var(--fg-2)",
            marginRight: "0.25rem",
          }}
        >
          Bits (m):
        </span>
        {SIZES.map((sz) => (
          <button key={sz} style={btn(m === sz)} onClick={() => setM(sz)}>
            {sz} bits ({sz / 8} B)
          </button>
        ))}
      </div>

      {/* Sliders */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <label
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.35rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            color: "var(--fg-1)",
          }}
        >
          <span>
            Inserted items (n):{" "}
            <strong style={{ color: "var(--accent)" }}>{n}</strong>
          </span>
          <input
            type="range"
            min={5}
            max={250}
            step={5}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            style={{ accentColor: "var(--accent)" }}
          />
        </label>

        <label
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.35rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            color: "var(--fg-1)",
          }}
        >
          <span>
            Hash functions (k):{" "}
            <strong style={{ color: "var(--teal)" }}>{k}</strong>{" "}
            <span style={{ color: "var(--fg-2)" }}>
              (optimal k* ≈ {optimalK})
            </span>
          </span>
          <input
            type="range"
            min={1}
            max={12}
            step={1}
            value={k}
            onChange={(e) => setK(Number(e.target.value))}
            style={{ accentColor: "var(--teal)" }}
          />
        </label>
      </div>

      {/* Curve SVG */}
      <div
        style={{
          overflowX: "auto",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-sm)",
          background: "var(--bg-0)",
          padding: "0.5rem",
        }}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="False positive rate curve as a function of hash count k"
          style={{ width: "100%", height: "auto", display: "block" }}
        >
          {/* Y-axis gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <g key={v}>
              <line
                x1={PAD_L}
                y1={yOf(v)}
                x2={W - PAD_R}
                y2={yOf(v)}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <text
                x={PAD_L - 6}
                y={yOf(v) + 3}
                textAnchor="end"
                fontFamily="var(--font-mono)"
                fontSize="9"
                fill="var(--fg-3)"
              >
                {Math.round(v * 100)}%
              </text>
            </g>
          ))}

          {/* X-axis ticks */}
          {K_RANGE.map((kk) => (
            <text
              key={kk}
              x={xOf(kk)}
              y={H - 8}
              textAnchor="middle"
              fontFamily="var(--font-mono)"
              fontSize="9.5"
              fill={kk === k ? "var(--accent)" : "var(--fg-3)"}
              fontWeight={kk === k ? 700 : 400}
            >
              {kk}
            </text>
          ))}

          {/* Optimal k vertical line */}
          <line
            x1={xOf(optClamped)}
            y1={PAD_T}
            x2={xOf(optClamped)}
            y2={H - PAD_B}
            stroke="var(--teal)"
            strokeDasharray="3 3"
            strokeWidth={1.25}
            opacity={0.8}
          />
          <text
            x={xOf(optClamped)}
            y={PAD_T - 4}
            textAnchor="middle"
            fontFamily="var(--font-mono)"
            fontSize="9"
            fill="var(--teal)"
          >
            k*={optimalK}
          </text>

          {/* FPR curve */}
          <path
            d={pathD}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.5}
          />

          {/* Current k point */}
          <circle
            cx={xOf(curPt.k)}
            cy={yOf(curPt.rate)}
            r={5}
            fill="var(--accent)"
            stroke="var(--bg-0)"
            strokeWidth={2}
          />
        </svg>
      </div>

      {/* Metrics row */}
      <div
        style={{
          marginTop: "0.9rem",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "0.75rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.75rem",
        }}
      >
        <div
          style={{
            padding: "0.6rem 0.75rem",
            background: "var(--bg-2)",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--border)",
          }}
        >
          <div style={{ color: "var(--fg-2)", fontSize: "0.68rem" }}>
            THEORETICAL LIE RATE
          </div>
          <div
            style={{
              color: "var(--accent)",
              fontSize: "1rem",
              fontWeight: 700,
              marginTop: 2,
            }}
          >
            {(theory * 100).toFixed(2)}%
          </div>
        </div>

        <div
          style={{
            padding: "0.6rem 0.75rem",
            background: "var(--bg-2)",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--border)",
          }}
        >
          <div style={{ color: "var(--fg-2)", fontSize: "0.68rem" }}>
            SIMULATED (1,000 TESTS)
          </div>
          <div
            style={{
              color: "var(--teal)",
              fontSize: "1rem",
              fontWeight: 700,
              marginTop: 2,
            }}
          >
            {empirical === null ? "…" : `${(empirical * 100).toFixed(2)}%`}
          </div>
        </div>

        <div
          style={{
            padding: "0.6rem 0.75rem",
            background: "var(--bg-2)",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--border)",
          }}
        >
          <div style={{ color: "var(--fg-2)", fontSize: "0.68rem" }}>
            BITS PER ITEM (m/n)
          </div>
          <div
            style={{
              color: "var(--fg-0)",
              fontSize: "1rem",
              fontWeight: 700,
              marginTop: 2,
            }}
          >
            {(m / n).toFixed(1)} bits
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FalsePositiveLab() {
  return (
    <InteractiveWrapper caption="Tune m (bits), n (items), and k (hashes). Too few hashes leaves collisions; too many hashes fills the array with 1s.">
      <Lab />
    </InteractiveWrapper>
  );
}
