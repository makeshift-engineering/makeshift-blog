import React from "react";

/**
 * Static illustration: How a Bloom filter hashes keys into a shared bit array.
 * No state, no hydration. Rendered once at build time.
 */

const W = 820;
const H = 310;

const BITS = 12;
const BIT_W = 50;
const BIT_H = 44;
const GAP = 8;
const START_X = (W - (BITS * BIT_W + (BITS - 1) * GAP)) / 2;
const BIT_Y = 185;

const FONT_MONO = "var(--font-mono)";

const xOf = (idx: number) => START_X + idx * (BIT_W + GAP);
const cxOf = (idx: number) => xOf(idx) + BIT_W / 2;

const PENGUIN_BITS = [1, 5, 9];
const WAL_BITS = [3, 5, 11];
const SET_BITS = new Set([...PENGUIN_BITS, ...WAL_BITS]);

const haloText = {
  fontFamily: FONT_MONO,
  paintOrder: "stroke fill",
  stroke: "var(--bg-0)",
  strokeWidth: 5,
  strokeLinejoin: "round" as const,
};

export default function BitArrayDiagram() {
  const penguinX = 220;
  const walX = 600;
  const keyY = 38;
  const keyW = 140;
  const keyH = 34;

  return (
    <figure
      style={{
        margin: "2rem 0",
        padding: "1.25rem 1rem 1rem",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
        background: "var(--bg-0)",
      }}
    >
      <div style={{ overflowX: "auto" }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Bloom filter bit array diagram showing keys apple and grape hashing to three bit positions each, sharing index 5."
          style={{
            width: "100%",
            minWidth: 640,
            height: "auto",
            display: "block",
          }}
        >
          <title>Hashing keys into a shared bit array</title>

          <defs>
            <marker
              id="bf-arr-accent"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 7 3.5, 0 7" fill="var(--accent)" />
            </marker>
            <marker
              id="bf-arr-teal"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 7 3.5, 0 7" fill="var(--teal)" />
            </marker>
          </defs>

          {/* Hash arrows from "penguin" */}
          {PENGUIN_BITS.map((idx, i) => {
            const sx = penguinX + (i - 1) * 26;
            const sy = keyY + keyH;
            const ex = cxOf(idx) - (idx === 5 ? 6 : 0);
            const ey = BIT_Y - 4;
            const midY = (sy + ey) / 2;
            return (
              <path
                key={`p-${idx}`}
                d={`M ${sx} ${sy} C ${sx} ${midY}, ${ex} ${midY}, ${ex} ${ey}`}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2}
                opacity={0.85}
                markerEnd="url(#bf-arr-accent)"
              />
            );
          })}

          {/* Hash arrows from "wal" */}
          {WAL_BITS.map((idx, i) => {
            const sx = walX + (i - 1) * 26;
            const sy = keyY + keyH;
            const ex = cxOf(idx) + (idx === 5 ? 6 : 0);
            const ey = BIT_Y - 4;
            const midY = (sy + ey) / 2;
            return (
              <path
                key={`w-${idx}`}
                d={`M ${sx} ${sy} C ${sx} ${midY}, ${ex} ${midY}, ${ex} ${ey}`}
                fill="none"
                stroke="var(--teal)"
                strokeWidth={2}
                opacity={0.85}
                markerEnd="url(#bf-arr-teal)"
              />
            );
          })}

          {/* Hash function label pill */}
          <text
            x={W / 2}
            y={122}
            textAnchor="middle"
            fontSize="11"
            fill="var(--fg-2)"
            {...haloText}
          >
            k = 3 hash functions: h₁(x), h₂(x), h₃(x)
          </text>

          {/* Key boxes */}
          <g>
            <rect
              x={penguinX - keyW / 2}
              y={keyY}
              width={keyW}
              height={keyH}
              rx={6}
              fill="var(--accent-subtle)"
              stroke="var(--accent)"
              strokeWidth={1.75}
            />
            <text
              x={penguinX}
              y={keyY + 21}
              textAnchor="middle"
              fontFamily={FONT_MONO}
              fontSize="13"
              fontWeight="700"
              fill="var(--accent)"
            >
              Add("apple")
            </text>
          </g>

          <g>
            <rect
              x={walX - keyW / 2}
              y={keyY}
              width={keyW}
              height={keyH}
              rx={6}
              fill="var(--teal-subtle)"
              stroke="var(--teal)"
              strokeWidth={1.75}
            />
            <text
              x={walX}
              y={keyY + 21}
              textAnchor="middle"
              fontFamily={FONT_MONO}
              fontSize="13"
              fontWeight="700"
              fill="var(--teal)"
            >
              Add("grape")
            </text>
          </g>

          {/* Bit array cells */}
          {Array.from({ length: BITS }).map((_, idx) => {
            const isSet = SET_BITS.has(idx);
            const isShared = idx === 5;
            const isPenguin = PENGUIN_BITS.includes(idx);
            const stroke = isShared
              ? "var(--fg-0)"
              : isPenguin
                ? "var(--accent)"
                : isSet
                  ? "var(--teal)"
                  : "var(--border-3)";
            const fill = isShared
              ? "var(--bg-3)"
              : isPenguin
                ? "var(--accent-subtle)"
                : isSet
                  ? "var(--teal-subtle)"
                  : "var(--bg-2)";
            const textFill = isShared
              ? "var(--fg-0)"
              : isPenguin
                ? "var(--accent)"
                : isSet
                  ? "var(--teal)"
                  : "var(--fg-3)";

            return (
              <g key={idx}>
                <rect
                  x={xOf(idx)}
                  y={BIT_Y}
                  width={BIT_W}
                  height={BIT_H}
                  rx={6}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSet ? 2 : 1.25}
                />
                <text
                  x={cxOf(idx)}
                  y={BIT_Y + 27}
                  textAnchor="middle"
                  fontFamily={FONT_MONO}
                  fontSize="16"
                  fontWeight="700"
                  fill={textFill}
                >
                  {isSet ? "1" : "0"}
                </text>
                <text
                  x={cxOf(idx)}
                  y={BIT_Y + BIT_H + 18}
                  textAnchor="middle"
                  fontFamily={FONT_MONO}
                  fontSize="10.5"
                  fill="var(--fg-2)"
                >
                  {idx}
                </text>
              </g>
            );
          })}

          {/* Shared bit callout */}
          <text
            x={cxOf(5)}
            y={BIT_Y + BIT_H + 36}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="10.5"
            fontWeight="600"
            fill="var(--fg-1)"
          >
            ↑ shared bit (collision)
          </text>

          {/* Legend */}
          <g transform={`translate(${START_X}, ${H - 10})`}>
            <circle cx={6} cy={-4} r={4.5} fill="var(--accent)" />
            <text
              x={16}
              y={0}
              fontFamily={FONT_MONO}
              fontSize="10.5"
              fill="var(--fg-1)"
            >
              "apple" → [1, 5, 9]
            </text>

            <circle cx={236} cy={-4} r={4.5} fill="var(--teal)" />
            <text
              x={246}
              y={0}
              fontFamily={FONT_MONO}
              fontSize="10.5"
              fill="var(--fg-1)"
            >
              "grape" → [3, 5, 11]
            </text>

            <circle cx={456} cy={-4} r={4.5} fill="var(--fg-3)" />
            <text
              x={466}
              y={0}
              fontFamily={FONT_MONO}
              fontSize="10.5"
              fill="var(--fg-2)"
            >
              Unset bits remain 0
            </text>
          </g>
        </svg>
      </div>
    </figure>
  );
}
