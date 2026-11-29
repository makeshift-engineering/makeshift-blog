import React, { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import InteractiveWrapper from "../../../components/interactive/InteractiveWrapper";

const BUCKETS = 8;
const RED = "#e5736d";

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

type BucketStatus = "idle" | "scanning" | "skipped" | "read-miss" | "read-hit";

function Race() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);
  const [scenario, setScenario] = useState<"missing" | "present">("missing");
  const [targetBucket, setTargetBucket] = useState<number>(5);
  const [falsePosBucket, setFalsePosBucket] = useState<number | null>(null);
  const [totals, setTotals] = useState({
    queries: 0,
    noFilterLookups: 0,
    withFilterLookups: 0,
  });

  useEffect(() => {
    if (!running) return;
    if (step >= BUCKETS - 1) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => {
      setStep((s) => s + 1);
    }, 240);
    return () => clearTimeout(t);
  }, [running, step]);

  const startQuery = (kind: "missing" | "present") => {
    const hitIdx =
      kind === "present" ? Math.floor(Math.random() * BUCKETS) : -1;
    // ~25% chance of a single false positive bucket so the lie rate stays visible
    const fpIdx =
      Math.random() < 0.25 ? Math.floor(Math.random() * BUCKETS) : null;
    const fpFinal = fpIdx === hitIdx ? null : fpIdx;

    setScenario(kind);
    setTargetBucket(hitIdx);
    setFalsePosBucket(fpFinal);
    setStep(0);
    setRunning(true);

    const bfLookups = (kind === "present" ? 1 : 0) + (fpFinal !== null ? 1 : 0);
    setTotals((prev) => ({
      queries: prev.queries + 1,
      noFilterLookups: prev.noFilterLookups + BUCKETS,
      withFilterLookups: prev.withFilterLookups + bfLookups,
    }));
  };

  const reset = () => {
    setRunning(false);
    setStep(-1);
    setFalsePosBucket(null);
    setTotals({ queries: 0, noFilterLookups: 0, withFilterLookups: 0 });
  };

  const statusWithout = (i: number): BucketStatus => {
    if (step < 0 || i > step) return "idle";
    if (i === step && running) return "scanning";
    if (scenario === "present" && i === targetBucket) return "read-hit";
    return "read-miss";
  };

  const statusWith = (i: number): BucketStatus => {
    if (step < 0 || i > step) return "idle";
    if (i === step && running) return "scanning";
    if (scenario === "present" && i === targetBucket) return "read-hit";
    if (i === falsePosBucket) return "read-miss";
    return "skipped";
  };

  const badgeStyle = (st: BucketStatus): CSSProperties => {
    const base: CSSProperties = {
      fontFamily: "var(--font-mono)",
      fontSize: "0.68rem",
      padding: "0.4rem 0.25rem",
      borderRadius: 5,
      textAlign: "center",
      border: "1px solid var(--border-2)",
      background: "var(--bg-2)",
      color: "var(--fg-3)",
      transition: "all 200ms var(--ease-out)",
    };
    if (st === "scanning") {
      return {
        ...base,
        borderColor: "var(--teal)",
        background: "var(--teal-subtle)",
        color: "var(--teal)",
      };
    }
    if (st === "skipped") {
      return {
        ...base,
        borderColor: "var(--accent)",
        background: "var(--accent-subtle)",
        color: "var(--accent)",
      };
    }
    if (st === "read-hit") {
      return {
        ...base,
        borderColor: "var(--accent)",
        background: "var(--accent-glow)",
        color: "var(--fg-0)",
        fontWeight: 700,
      };
    }
    if (st === "read-miss") {
      return {
        ...base,
        borderColor: RED,
        background: "rgba(229, 115, 109, 0.14)",
        color: RED,
      };
    }
    return base;
  };

  const labelFor = (st: BucketStatus) => {
    switch (st) {
      case "scanning":
        return "…";
      case "skipped":
        return "SKIP";
      case "read-hit":
        return "FOUND";
      case "read-miss":
        return "SCAN";
      default:
        return "IDLE";
    }
  };

  return (
    <div style={{ fontFamily: "var(--font-body)" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "1rem",
        }}
      >
        <button
          style={btn(true, running)}
          disabled={running}
          onClick={() => startQuery("missing")}
        >
          Search Missing Item
        </button>
        <button
          style={btn(false, running)}
          disabled={running}
          onClick={() => startQuery("present")}
        >
          Search Existing Item
        </button>
        <button style={btn(false, running)} disabled={running} onClick={reset}>
          Reset
        </button>
      </div>

      {/* Track 1: Without Bloom filter */}
      <div style={{ marginBottom: "1rem" }}>
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.72rem",
            color: "var(--fg-2)",
            marginBottom: "0.4rem",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>Without Bloom filter (search every bucket)</span>
          <span style={{ color: RED }}>
            {totals.queries > 0 ? `${totals.noFilterLookups} slow scans` : "—"}
          </span>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(8, minmax(0, 1fr))",
            gap: "6px",
          }}
        >
          {Array.from({ length: BUCKETS }).map((_, i) => {
            const st = statusWithout(i);
            return (
              <div key={i} style={badgeStyle(st)}>
                <div style={{ fontSize: "0.6rem", opacity: 0.75 }}>
                  part-{i + 1}
                </div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>
                  {labelFor(st)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Track 2: With Bloom filter */}
      <div>
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.72rem",
            color: "var(--fg-2)",
            marginBottom: "0.4rem",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>With Bloom filter (check bits first, skip on NO)</span>
          <span style={{ color: "var(--accent)" }}>
            {totals.queries > 0 ? `${totals.withFilterLookups} slow scans` : "—"}
          </span>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(8, minmax(0, 1fr))",
            gap: "6px",
          }}
        >
          {Array.from({ length: BUCKETS }).map((_, i) => {
            const st = statusWith(i);
            return (
              <div key={i} style={badgeStyle(st)}>
                <div style={{ fontSize: "0.6rem", opacity: 0.75 }}>
                  part-{i + 1}
                </div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>
                  {labelFor(st)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          marginTop: "0.9rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.74rem",
          color: "var(--fg-2)",
        }}
      >
        {step < 0
          ? "Click a search button to see how a Bloom filter guards expensive lookups across 8 partitions."
          : running
            ? "Checking partitions…"
            : falsePosBucket !== null
              ? `Notice part-${falsePosBucket + 1}: a false positive triggered 1 extra scan, while the other ${BUCKETS - 1 - (scenario === "present" ? 1 : 0)} partitions were safely skipped.`
              : scenario === "missing"
                ? `All ${BUCKETS} filters returned DEFINITELY NO — 0 slow scans needed!`
                : `Skipped ${BUCKETS - 1} partitions and scanned only part-${targetBucket + 1}.`}
      </div>
    </div>
  );
}

export default function LookupRace() {
  return (
    <InteractiveWrapper caption="Guarding 8 expensive data partitions. Whenever a Bloom filter says NO, that partition is skipped completely.">
      <Race />
    </InteractiveWrapper>
  );
}
