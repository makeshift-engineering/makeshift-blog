import React, { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import InteractiveWrapper from "../../../components/interactive/InteractiveWrapper";

const M = 16;
const K = 3;
const RED = "#e5736d";
const AMBER = "#f0b35e";

const btn = (primary = false, disabled = false): CSSProperties => ({
  fontFamily: "var(--font-mono)",
  fontSize: "0.75rem",
  padding: "0.45rem 0.8rem",
  borderRadius: "var(--radius-sm)",
  border: `1px solid ${primary ? "var(--accent)" : "var(--border-3)"}`,
  background: primary ? "var(--accent-subtle)" : "var(--bg-2)",
  color: primary ? "var(--accent)" : "var(--fg-1)",
  cursor: disabled ? "not-allowed" : "pointer",
  opacity: disabled ? 0.45 : 1,
});

const field: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "0.8125rem",
  padding: "0.45rem 0.65rem",
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--border-3)",
  background: "var(--bg-0)",
  color: "var(--fg-0)",
};

/** FNV-1a 32-bit hash */
function fnv1a(str: string, seed = 2166136261): number {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Kirsch-Mitzenmacher double hashing: h_i(x) = (h1 + i * h2) mod m */
function hashPositions(key: string, m = M, k = K): number[] {
  const h1 = fnv1a(key, 2166136261);
  const h2 = fnv1a(key, 0x9e3779b9) | 1; // ensure odd
  const out: number[] = [];
  for (let i = 0; i < k; i++) {
    out.push(((h1 + Math.imul(i, h2)) >>> 0) % m);
  }
  return out;
}

type Mode = "idle" | "add" | "check";

function Playground() {
  const [bits, setBits] = useState<number[]>(() => Array(M).fill(0));
  const [added, setAdded] = useState<string[]>([]);
  const [input, setInput] = useState("apple");
  const [mode, setMode] = useState<Mode>("idle");
  const [probed, setProbed] = useState<number[]>([]);
  const [revealStep, setRevealStep] = useState(0);
  const [verdict, setVerdict] = useState<{
    text: string;
    color: string;
  } | null>(null);

  // Seed initial demo keys on mount
  useEffect(() => {
    const initial = ["apple", "grape"];
    const nextBits = Array(M).fill(0);
    for (const k of initial) {
      for (const pos of hashPositions(k)) nextBits[pos] = 1;
    }
    setBits(nextBits);
    setAdded(initial);
  }, []);

  // Animate probes 1..K one by one
  useEffect(() => {
    if (mode === "idle" || revealStep >= K) return;
    const t = setTimeout(() => {
      setRevealStep((s) => s + 1);
    }, 220);
    return () => clearTimeout(t);
  }, [mode, revealStep]);

  const runAdd = (raw?: string) => {
    const key = (raw ?? input).trim().toLowerCase();
    if (!key) return;
    setInput(key);
    const pos = hashPositions(key);
    setMode("add");
    setProbed(pos);
    setRevealStep(1);
    setBits((prev) => {
      const copy = [...prev];
      for (const p of pos) copy[p] = 1;
      return copy;
    });
    setAdded((prev) => (prev.includes(key) ? prev : [...prev, key]));
    setVerdict({
      text: `Added "${key}" → flipped bits [${pos.join(", ")}] to 1`,
      color: "var(--accent)",
    });
  };

  const runCheck = (raw?: string) => {
    const key = (raw ?? input).trim().toLowerCase();
    if (!key) return;
    setInput(key);
    const pos = hashPositions(key);
    setMode("check");
    setProbed(pos);
    setRevealStep(1);

    const allOne = pos.every((p) => bits[p] === 1);
    const actuallyThere = added.includes(key);

    if (!allOne) {
      const zeroAt = pos.filter((p) => bits[p] === 0);
      setVerdict({
        text: `Check("${key}") → DEFINITELY NO (bit ${zeroAt.join(", ")} is 0)`,
        color: RED,
      });
    } else if (actuallyThere) {
      setVerdict({
        text: `Check("${key}") → PROBABLY YES (all bits [${pos.join(", ")}] are 1 — true positive)`,
        color: "var(--accent)",
      });
    } else {
      setVerdict({
        text: `Check("${key}") → PROBABLY YES (FALSE POSITIVE! Never added, but [${pos.join(", ")}] were already 1)`,
        color: AMBER,
      });
    }
  };

  const reset = () => {
    setBits(Array(M).fill(0));
    setAdded([]);
    setMode("idle");
    setProbed([]);
    setRevealStep(0);
    setVerdict({
      text: "Cleared filter. All 16 bits reset to 0.",
      color: "var(--fg-2)",
    });
  };

  const activeProbes = probed.slice(0, revealStep);
  const setCount = bits.reduce((a, b) => a + b, 0);

  return (
    <div style={{ fontFamily: "var(--font-body)" }}>
      <style>{`
        @keyframes bf-pop {
          0% { transform: scale(0.85); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
      `}</style>

      {/* Controls */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          alignItems: "center",
          marginBottom: "0.75rem",
        }}
      >
        <input
          style={{ ...field, width: "10rem" }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") runCheck();
          }}
          placeholder="type a key…"
          aria-label="key to add or check"
        />
        <button style={btn(true)} onClick={() => runAdd()}>
          Add
        </button>
        <button style={btn(false)} onClick={() => runCheck()}>
          MightContain
        </button>
        <button style={btn(false)} onClick={reset}>
          Reset
        </button>
      </div>

      {/* Quick presets */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.4rem",
          alignItems: "center",
          marginBottom: "1rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.72rem",
          color: "var(--fg-2)",
        }}
      >
        <span>Try checking:</span>
        {["apple", "mango", "cherry", "melon", "peach"].map((w) => (
          <button
            key={w}
            onClick={() => runCheck(w)}
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              padding: "0.2rem 0.5rem",
              borderRadius: "4px",
              border: "1px solid var(--border-2)",
              background: "var(--bg-2)",
              color: "var(--fg-1)",
              cursor: "pointer",
            }}
          >
            "{w}"
          </button>
        ))}
      </div>

      {/* 16-bit array grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(36px, 1fr))",
          gap: "6px",
          padding: "0.9rem",
          background: "var(--bg-0)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-sm)",
        }}
      >
        {bits.map((val, idx) => {
          const isProbed = activeProbes.includes(idx);
          const isMiss = mode === "check" && isProbed && val === 0;
          const isHit = isProbed && val === 1;

          const borderColor = isMiss
            ? RED
            : isHit
              ? mode === "check" && verdict?.color === AMBER
                ? AMBER
                : "var(--accent)"
              : val === 1
                ? "var(--teal)"
                : "var(--border-2)";

          const bg = isMiss
            ? "rgba(229, 115, 109, 0.14)"
            : isHit
              ? "var(--accent-subtle)"
              : val === 1
                ? "var(--teal-subtle)"
                : "var(--bg-2)";

          const textColor = isMiss
            ? RED
            : isHit
              ? mode === "check" && verdict?.color === AMBER
                ? AMBER
                : "var(--accent)"
              : val === 1
                ? "var(--teal)"
                : "var(--fg-3)";

          return (
            <div
              key={idx}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: 40,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: 5,
                  border: `1.5px solid ${borderColor}`,
                  background: bg,
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  color: textColor,
                  transition: "all 200ms var(--ease-out)",
                  animation: isProbed ? "bf-pop 280ms var(--ease-out)" : undefined,
                }}
              >
                {val}
              </div>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.65rem",
                  color: isProbed ? textColor : "var(--fg-3)",
                  fontWeight: isProbed ? 700 : 400,
                }}
              >
                {idx}
              </span>
            </div>
          );
        })}
      </div>

      {/* Verdict & Stats */}
      <div
        style={{
          marginTop: "0.85rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.78rem",
          color: verdict ? verdict.color : "var(--fg-2)",
          minHeight: "1.4rem",
        }}
      >
        {verdict
          ? verdict.text
          : `Ready. Added keys: ${added.join(", ") || "none"}`}
      </div>

      <div
        style={{
          marginTop: "0.5rem",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "0.5rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.72rem",
          color: "var(--fg-2)",
        }}
      >
        <span>
          Added ({added.length}):{" "}
          <strong style={{ color: "var(--fg-1)" }}>
            {added.length ? added.join(", ") : "—"}
          </strong>
        </span>
        <span>
          Bits set:{" "}
          <strong style={{ color: "var(--fg-1)" }}>
            {setCount} / {M} ({Math.round((setCount / M) * 100)}%)
          </strong>
        </span>
      </div>
    </div>
  );
}

export default function HashPlayground() {
  return (
    <InteractiveWrapper caption="16-bit Bloom filter with k = 3 hash functions. Add keys to saturate bits, then test absent words to trigger a false positive.">
      <Playground />
    </InteractiveWrapper>
  );
}
