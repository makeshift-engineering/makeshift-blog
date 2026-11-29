import React, { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import InteractiveWrapper from "../../../components/interactive/InteractiveWrapper";

const RED = "#e5736d";
const AMBER = "#f0b35e";
const FONT_MONO = "var(--font-mono)";

const btn = (primary = false, disabled = false): CSSProperties => ({
  fontFamily: FONT_MONO,
  fontSize: "0.75rem",
  padding: "0.45rem 0.8rem",
  borderRadius: "var(--radius-sm)",
  border: `1px solid ${primary ? "var(--accent)" : "var(--border-3)"}`,
  background: primary ? "var(--accent-subtle)" : "var(--bg-2)",
  color: primary ? "var(--accent)" : "var(--fg-1)",
  cursor: disabled ? "not-allowed" : "pointer",
  opacity: disabled ? 0.45 : 1,
});

type Outcome = "hit" | "miss-blocked" | "false-positive";

interface Packet {
  id: number;
  outcome: Outcome;
  durationMs: number;
}

const W = 680;
const H = 220;

function GatekeeperRace() {
  const [fpr, setFpr] = useState(0.05);
  const [speed, setSpeed] = useState(1);
  const [packets, setPackets] = useState<Packet[]>([]);
  const [bursting, setBursting] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    directScans: 0,
    directWasted: 0,
    guardedScans: 0,
    guardedBlocked: 0,
    guardedFP: 0,
  });

  const nextId = useRef(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const emitOne = (kind: "missing" | "present") => {
    const isFP = kind === "missing" && Math.random() < fpr;
    const outcome: Outcome =
      kind === "present"
        ? "hit"
        : isFP
          ? "false-positive"
          : "miss-blocked";

    const id = nextId.current++;
    const durationMs = Math.round(650 / speedRef.current);
    setPackets((prev) => [...prev.slice(-10), { id, outcome, durationMs }]);

    setStats((s) => ({
      total: s.total + 1,
      directScans: s.directScans + 1,
      directWasted: s.directWasted + (kind === "missing" ? 1 : 0),
      guardedScans:
        s.guardedScans + (outcome === "hit" || outcome === "false-positive" ? 1 : 0),
      guardedBlocked: s.guardedBlocked + (outcome === "miss-blocked" ? 1 : 0),
      guardedFP: s.guardedFP + (outcome === "false-positive" ? 1 : 0),
    }));
  };

  const runBurst = (count = 20) => {
    if (bursting) return;
    setBursting(true);
    let sent = 0;

    const tick = () => {
      // 80% missing queries (typical cache-penetration / lookup miss workload)
      const kind = Math.random() < 0.8 ? "missing" : "present";
      emitOne(kind);
      sent++;
      if (sent < count) {
        timerRef.current = setTimeout(tick, Math.round(130 / speedRef.current));
      } else {
        setBursting(false);
      }
    };
    tick();
  };

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setBursting(false);
    setPackets([]);
    setStats({
      total: 0,
      directScans: 0,
      directWasted: 0,
      guardedScans: 0,
      guardedBlocked: 0,
      guardedFP: 0,
    });
  };

  const savedPct =
    stats.directScans > 0
      ? Math.round(
          ((stats.directScans - stats.guardedScans) / stats.directScans) * 100
        )
      : 0;

  const directMs = stats.directScans * 50;
  const guardedMs = stats.guardedScans * 50;

  return (
    <div style={{ fontFamily: "var(--font-body)" }}>
      <style>{`
        @keyframes bf-travel-direct {
          0% { transform: translateX(0px); opacity: 0; }
          10% { opacity: 1; }
          85% { opacity: 1; }
          100% { transform: translateX(465px); opacity: 0; }
        }
        @keyframes bf-travel-blocked {
          0% { transform: translate(0px, 0px); opacity: 0; }
          12% { opacity: 1; }
          52% { transform: translate(232px, 0px); opacity: 1; }
          85% { transform: translate(232px, 42px); opacity: 0.9; }
          100% { transform: translate(232px, 50px); opacity: 0; }
        }
        @keyframes bf-travel-pass {
          0% { transform: translateX(0px); opacity: 0; }
          10% { opacity: 1; }
          85% { opacity: 1; }
          100% { transform: translateX(465px); opacity: 0; }
        }
      `}</style>

      {/* Controls */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          alignItems: "center",
          marginBottom: "0.9rem",
        }}
      >
        <button
          style={btn(true, bursting)}
          disabled={bursting}
          onClick={() => runBurst(20)}
        >
          {bursting ? "Streaming 20 queries…" : "Burst 20 Queries (80% missing)"}
        </button>
        <button
          style={btn(false, bursting)}
          disabled={bursting}
          onClick={() => emitOne("missing")}
        >
          1 Missing Item
        </button>
        <button
          style={btn(false, bursting)}
          disabled={bursting}
          onClick={() => emitOne("present")}
        >
          1 Existing Item
        </button>
        <button style={btn(false, false)} onClick={reset}>
          Reset
        </button>
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            marginLeft: "auto",
            fontFamily: FONT_MONO,
            fontSize: "0.75rem",
            color: "var(--fg-2)",
          }}
        >
          <span>
            Speed:{" "}
            <strong style={{ color: "var(--fg-1)" }}>{speed.toFixed(2).replace(/\.00$/, "")}x</strong>
          </span>
          <input
            type="range"
            min={0.25}
            max={2.5}
            step={0.25}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="animation speed"
            style={{ width: "5.5rem", accentColor: "var(--accent)" }}
          />
        </label>
      </div>

      {/* Pipeline SVG */}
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
          aria-label="Comparison between direct slow storage lookups and lookups guarded by an in-memory Bloom filter"
          style={{
            width: "100%",
            minWidth: 540,
            height: "auto",
            display: "block",
          }}
        >
          <defs>
            <marker
              id="gk-arr"
              markerWidth="6"
              markerHeight="6"
              refX="5"
              refY="3"
              orient="auto"
            >
              <polygon points="0 0, 6 3, 0 6" fill="var(--border-3)" />
            </marker>
            <marker
              id="gk-arr-green"
              markerWidth="6"
              markerHeight="6"
              refX="5"
              refY="3"
              orient="auto"
            >
              <polygon points="0 0, 6 3, 0 6" fill="var(--accent)" />
            </marker>
          </defs>

          {/* ================= TOP TRACK: UNGUARDED ================= */}
          <text
            x={20}
            y={26}
            fontFamily={FONT_MONO}
            fontSize="11"
            fontWeight="700"
            fill="var(--fg-2)"
          >
            WITHOUT BLOOM FILTER (every query hits slow storage)
          </text>

          {/* Track line */}
          <line
            x1={110}
            y1={55}
            x2={555}
            y2={55}
            stroke="var(--border-3)"
            strokeWidth={2}
            markerEnd="url(#gk-arr)"
          />

          {/* Query source box */}
          <rect
            x={20}
            y={37}
            width={90}
            height={36}
            rx={6}
            fill="var(--bg-2)"
            stroke="var(--border-3)"
            strokeWidth={1.5}
          />
          <text
            x={65}
            y={59}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="11"
            fill="var(--fg-1)"
          >
            Query
          </text>

          {/* Slow storage box */}
          <rect
            x={560}
            y={35}
            width={105}
            height={40}
            rx={6}
            fill="rgba(229, 115, 109, 0.08)"
            stroke={RED}
            strokeWidth={1.5}
          />
          <text
            x={612}
            y={53}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="10.5"
            fontWeight="700"
            fill={RED}
          >
            Slow Storage
          </text>
          <text
            x={612}
            y={67}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="9.5"
            fill="var(--fg-2)"
          >
            ~50 ms / scan
          </text>

          {/* Animated dots on top track */}
          {packets.map((p) => (
            <circle
              key={`top-${p.id}`}
              cx={110}
              cy={55}
              r={5.5}
              fill={p.outcome === "hit" ? "var(--teal)" : RED}
              style={{
                animation: `bf-travel-direct ${p.durationMs}ms linear forwards`,
              }}
            />
          ))}

          {/* ================= BOTTOM TRACK: GUARDED ================= */}
          <text
            x={20}
            y={114}
            fontFamily={FONT_MONO}
            fontSize="11"
            fontWeight="700"
            fill="var(--accent)"
          >
            WITH BLOOM FILTER (missing items stopped in RAM)
          </text>

          {/* Line: Query -> Bloom Filter */}
          <line
            x1={110}
            y1={143}
            x2={278}
            y2={143}
            stroke="var(--border-3)"
            strokeWidth={2}
            markerEnd="url(#gk-arr)"
          />

          {/* Line: Bloom Filter -> Slow Storage */}
          <line
            x1={405}
            y1={143}
            x2={555}
            y2={143}
            stroke="var(--border-3)"
            strokeWidth={2}
            markerEnd="url(#gk-arr)"
          />
          <text
            x={480}
            y={134}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="9.5"
            fill="var(--fg-2)"
          >
            MAYBE → check
          </text>

          {/* Rejection branch down */}
          <line
            x1={342}
            y1={163}
            x2={342}
            y2={192}
            stroke="var(--accent)"
            strokeWidth={1.75}
            strokeDasharray="3 3"
            markerEnd="url(#gk-arr-green)"
          />
          <text
            x={354}
            y={189}
            fontFamily={FONT_MONO}
            fontSize="9.5"
            fontWeight="700"
            fill="var(--accent)"
          >
            NO → skipped (0 ms)
          </text>

          {/* Query source box */}
          <rect
            x={20}
            y={125}
            width={90}
            height={36}
            rx={6}
            fill="var(--bg-2)"
            stroke="var(--border-3)"
            strokeWidth={1.5}
          />
          <text
            x={65}
            y={147}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="11"
            fill="var(--fg-1)"
          >
            Query
          </text>

          {/* Bloom Filter gatekeeper box */}
          <rect
            x={282}
            y={123}
            width={123}
            height={40}
            rx={6}
            fill="var(--accent-subtle)"
            stroke="var(--accent)"
            strokeWidth={1.75}
          />
          <text
            x={343}
            y={141}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="10.5"
            fontWeight="700"
            fill="var(--accent)"
          >
            Bloom Filter
          </text>
          <text
            x={343}
            y={155}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="9.5"
            fill="var(--fg-2)"
          >
            RAM (~0.01 ms)
          </text>

          {/* Slow storage box (bottom) */}
          <rect
            x={560}
            y={123}
            width={105}
            height={40}
            rx={6}
            fill="var(--bg-2)"
            stroke="var(--border-3)"
            strokeWidth={1.5}
          />
          <text
            x={612}
            y={141}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="10.5"
            fontWeight="700"
            fill="var(--fg-1)"
          >
            Slow Storage
          </text>
          <text
            x={612}
            y={155}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="9.5"
            fill="var(--fg-2)"
          >
            ~50 ms / scan
          </text>

          {/* Animated dots on bottom track */}
          {packets.map((p) => {
            const color =
              p.outcome === "hit"
                ? "var(--teal)"
                : p.outcome === "false-positive"
                  ? AMBER
                  : "var(--accent)";
            const anim =
              p.outcome === "miss-blocked"
                ? `bf-travel-blocked ${p.durationMs}ms ease-out forwards`
                : `bf-travel-pass ${p.durationMs}ms linear forwards`;
            return (
              <circle
                key={`bot-${p.id}`}
                cx={110}
                cy={143}
                r={5.5}
                fill={color}
                style={{ animation: anim }}
              />
            );
          })}
        </svg>
      </div>

      {/* Live Metrics */}
      <div
        style={{
          marginTop: "0.9rem",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "0.75rem",
          fontFamily: FONT_MONO,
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
            WITHOUT FILTER
          </div>
          <div
            style={{
              color: RED,
              fontSize: "1rem",
              fontWeight: 700,
              marginTop: 2,
            }}
          >
            {stats.directScans} scans ({directMs} ms)
          </div>
          <div style={{ color: "var(--fg-3)", fontSize: "0.68rem" }}>
            {stats.directWasted} wasted on misses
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
            WITH BLOOM FILTER
          </div>
          <div
            style={{
              color: "var(--accent)",
              fontSize: "1rem",
              fontWeight: 700,
              marginTop: 2,
            }}
          >
            {stats.guardedScans} scans ({guardedMs} ms)
          </div>
          <div style={{ color: "var(--fg-3)", fontSize: "0.68rem" }}>
            {stats.guardedBlocked} blocked · {stats.guardedFP} false alarms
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
            WORK AVOIDED
          </div>
          <div
            style={{
              color: "var(--teal)",
              fontSize: "1rem",
              fontWeight: 700,
              marginTop: 2,
            }}
          >
            {stats.total > 0 ? `${savedPct}%` : "—"}
          </div>
          <div style={{ color: "var(--fg-3)", fontSize: "0.68rem" }}>
            <label style={{ cursor: "pointer" }}>
              Lie rate:{" "}
              <select
                value={fpr}
                onChange={(e) => setFpr(Number(e.target.value))}
                style={{
                  background: "var(--bg-0)",
                  color: "var(--fg-1)",
                  border: "1px solid var(--border-3)",
                  borderRadius: 4,
                  fontFamily: FONT_MONO,
                  fontSize: "0.68rem",
                }}
              >
                <option value={0.01}>1%</option>
                <option value={0.05}>5%</option>
                <option value={0.15}>15%</option>
              </select>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LookupRace() {
  return (
    <InteractiveWrapper caption="Green dots are missing items rejected in RAM. Teal dots are real hits. Amber dots are rare false positives that slip through to slow storage.">
      <GatekeeperRace />
    </InteractiveWrapper>
  );
}
