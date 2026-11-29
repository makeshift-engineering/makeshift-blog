import React from "react";

/**
 * Static illustration: Why deleting from a standard Bloom filter breaks other keys.
 * No state, no hydration. Rendered once at build time.
 */

const W = 820;
const H = 315;

const BITS = 12;
const BIT_W = 50;
const BIT_H = 44;
const GAP = 8;
const START_X = (W - (BITS * BIT_W + (BITS - 1) * GAP)) / 2;
const BIT_Y = 175;

const RED = "#e5736d";
const FONT_MONO = "var(--font-mono)";

const xOf = (idx: number) => START_X + idx * (BIT_W + GAP);
const cxOf = (idx: number) => xOf(idx) + BIT_W / 2;

const ZEROED_BITS = [1, 5, 9];
const WAL_BITS = [3, 5, 11];

const haloText = {
  fontFamily: FONT_MONO,
  paintOrder: "stroke fill",
  stroke: "var(--bg-0)",
  strokeWidth: 5,
  strokeLinejoin: "round" as const,
};

export default function DeleteCollisionDiagram() {
  const delX = 220;
  const queryX = 600;
  const keyY = 36;
  const keyW = 178;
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
          aria-label="Diagram showing why deleting apple by zeroing bits 1, 5, and 9 breaks a subsequent lookup for grape at bit 5, causing a false negative."
          style={{
            width: "100%",
            minWidth: 640,
            height: "auto",
            display: "block",
          }}
        >
          <title>Why deletion causes false negatives in a Bloom filter</title>

          <defs>
            <marker
              id="bfd-arr-red"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 7 3.5, 0 7" fill={RED} />
            </marker>
            <marker
              id="bfd-arr-teal"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 7 3.5, 0 7" fill="var(--teal)" />
            </marker>
          </defs>

          {/* Arrows for naive Delete("penguin") */}
          {ZEROED_BITS.map((idx, i) => {
            const sx = delX + (i - 1) * 26;
            const sy = keyY + keyH;
            const ex = cxOf(idx) - (idx === 5 ? 7 : 0);
            const ey = BIT_Y - 4;
            const midY = (sy + ey) / 2;
            return (
              <path
                key={`d-${idx}`}
                d={`M ${sx} ${sy} C ${sx} ${midY}, ${ex} ${midY}, ${ex} ${ey}`}
                fill="none"
                stroke={RED}
                strokeWidth={2}
                strokeDasharray="4 3"
                markerEnd="url(#bfd-arr-red)"
              />
            );
          })}

          {/* Arrows for Check("wal") */}
          {WAL_BITS.map((idx, i) => {
            const sx = queryX + (i - 1) * 26;
            const sy = keyY + keyH;
            const ex = cxOf(idx) + (idx === 5 ? 7 : 0);
            const ey = BIT_Y - 4;
            const midY = (sy + ey) / 2;
            const isBroken = idx === 5;
            return (
              <path
                key={`q-${idx}`}
                d={`M ${sx} ${sy} C ${sx} ${midY}, ${ex} ${midY}, ${ex} ${ey}`}
                fill="none"
                stroke={isBroken ? RED : "var(--teal)"}
                strokeWidth={isBroken ? 2.25 : 1.75}
                markerEnd={isBroken ? "url(#bfd-arr-red)" : "url(#bfd-arr-teal)"}
              />
            );
          })}

          <text
            x={delX - 10}
            y={124}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill={RED}
            {...haloText}
          >
            clears bits 1, 5, 9 → 0
          </text>

          <text
            x={queryX + 10}
            y={124}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill={RED}
            {...haloText}
          >
            sees 0 at index 5 → returns FALSE!
          </text>

          {/* Action boxes */}
          <g>
            <rect
              x={delX - keyW / 2}
              y={keyY}
              width={keyW}
              height={keyH}
              rx={6}
              fill="var(--bg-1)"
              stroke={RED}
              strokeDasharray="4 3"
              strokeWidth={1.75}
            />
            <text
              x={delX}
              y={keyY + 21}
              textAnchor="middle"
              fontFamily={FONT_MONO}
              fontSize="12.5"
              fontWeight="700"
              fill={RED}
            >
              Delete("apple")?
            </text>
          </g>

          <g>
            <rect
              x={queryX - keyW / 2}
              y={keyY}
              width={keyW}
              height={keyH}
              rx={6}
              fill="var(--teal-subtle)"
              stroke="var(--teal)"
              strokeWidth={1.75}
            />
            <text
              x={queryX}
              y={keyY + 21}
              textAnchor="middle"
              fontFamily={FONT_MONO}
              fontSize="12.5"
              fontWeight="700"
              fill="var(--teal)"
            >
              MightContain("grape")
            </text>
          </g>

          {/* Bit array cells */}
          {Array.from({ length: BITS }).map((_, idx) => {
            const wasZeroed = ZEROED_BITS.includes(idx);
            const isWalAlive = idx === 3 || idx === 11;
            const isBrokenShared = idx === 5;

            const stroke = wasZeroed
              ? RED
              : isWalAlive
                ? "var(--teal)"
                : "var(--border-3)";
            const fill = isBrokenShared
              ? "rgba(229, 115, 109, 0.14)"
              : isWalAlive
                ? "var(--teal-subtle)"
                : "var(--bg-2)";
            const val = isWalAlive ? "1" : "0";
            const textFill = wasZeroed
              ? RED
              : isWalAlive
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
                  strokeDasharray={wasZeroed ? "3 2" : undefined}
                  strokeWidth={wasZeroed || isWalAlive ? 2 : 1.25}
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
                  {val}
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

          {/* Broken shared bit annotation */}
          <text
            x={cxOf(5)}
            y={BIT_Y + BIT_H + 38}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize="10.5"
            fontWeight="700"
            fill={RED}
          >
            ↑ bit 5 wiped! "grape" is falsely reported missing
          </text>

          {/* Legend */}
          <g transform={`translate(${START_X}, ${H - 10})`}>
            <circle cx={6} cy={-4} r={4.5} fill={RED} />
            <text
              x={16}
              y={0}
              fontFamily={FONT_MONO}
              fontSize="10.5"
              fill="var(--fg-1)"
            >
              Zeroing bits breaks overlapping keys (false negative!)
            </text>
          </g>
        </svg>
      </div>
    </figure>
  );
}
