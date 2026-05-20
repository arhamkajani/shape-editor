import React from 'react';

const HANDLE_SIZE = 7;   // px, visual size of resize handles
const ROTATE_OFFSET = 28; // px above the bounding box

/**
 * Handle positions in local shape coordinates (before rotation).
 * Index → [localX multiplier, localY multiplier]
 * 0=TL, 1=TC, 2=TR, 3=MR, 4=BR, 5=BC, 6=BL, 7=ML
 */
const HANDLE_DIRS = [
  [-1,-1],[0,-1],[1,-1],
  [ 1, 0],
  [ 1, 1],[0, 1],[-1, 1],
  [-1, 0],
];

const HANDLE_CURSORS = [
  'nwse-resize','ns-resize','nesw-resize',
  'ew-resize',
  'nwse-resize','ns-resize','nesw-resize',
  'ew-resize',
];

/**
 * Renders the selection overlay for the selected shape:
 * - Dashed bounding-box outline
 * - 8 resize handles at corners + edge midpoints
 * - 1 rotation handle above the top edge
 * - Thin connector line from top center to rotation handle
 *
 * All elements are inside the same SVG transform group as the shape
 * (translate + rotate), so they automatically track the shape's position
 * and rotation.
 */
export default function SelectionOverlay({
  shape, onResizeMouseDown, onRotateMouseDown, resizeCursors,
}) {
  const { cx, cy, w, h, rotation, type } = shape;
  const hw = w / 2;
  const hh = h / 2;
  const transform = `translate(${cx}, ${cy}) rotate(${rotation})`;

  // For lines, we show a simpler overlay
  const isLine = type === 'line';

  return (
    <g transform={transform} style={{ pointerEvents: 'none' }}>

      {/* ── Selection outline ── */}
      {isLine ? (
        <line
          x1={-hw} y1={0} x2={hw} y2={0}
          stroke="var(--selection-stroke)"
          strokeWidth={2}
          strokeDasharray="5 3"
          strokeLinecap="round"
          opacity={0.9}
        />
      ) : (
        <rect
          x={-hw} y={-hh}
          width={w} height={h}
          fill="none"
          stroke="var(--selection-stroke)"
          strokeWidth={1.5}
          strokeDasharray="6 3"
          rx={type === 'rect' ? 4 : 0}
          opacity={0.9}
        />
      )}

      {/* ── Rotation handle connector ── */}
      {!isLine && (
        <>
          <line
            x1={0} y1={-hh}
            x2={0} y2={-hh - ROTATE_OFFSET}
            stroke="var(--selection-stroke)"
            strokeWidth={1}
            opacity={0.4}
          />
          {/* Rotation handle circle */}
          <circle
            cx={0} cy={-hh - ROTATE_OFFSET}
            r={6}
            fill="var(--bg-panel)"
            stroke="var(--selection-stroke)"
            strokeWidth={1.5}
            style={{ cursor: 'crosshair', pointerEvents: 'all' }}
            onMouseDown={(e) => { e.stopPropagation(); onRotateMouseDown(e); }}
          />
          {/* Rotation icon inside handle */}
          <text
            x={0} y={-hh - ROTATE_OFFSET + 0.5}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={7}
            fill="var(--accent)"
            style={{ pointerEvents: 'none', userSelect: 'none' }}
          >
            ↻
          </text>
        </>
      )}

      {/* ── Resize handles ── */}
      {HANDLE_DIRS.map(([hx, hy], idx) => {
        // Skip edge-midpoint handles for line and small shapes
        const isEdgeMid = hx === 0 || hy === 0;
        if (isLine && isEdgeMid && hy === 0) {
          // For lines, only show left/right handles
          if (!(hx !== 0 && hy === 0)) return null;
        }
        const lx = hx * hw;
        const ly = hy * hh;
        const cursor = resizeCursors?.[idx] ?? HANDLE_CURSORS[idx];

        return (
          <rect
            key={idx}
            x={lx - HANDLE_SIZE / 2}
            y={ly - HANDLE_SIZE / 2}
            width={HANDLE_SIZE}
            height={HANDLE_SIZE}
            rx={1.5}
            fill="var(--handle-fill)"
            stroke="var(--handle-stroke)"
            strokeWidth={1.5}
            style={{ cursor, pointerEvents: 'all' }}
            onMouseDown={(e) => {
              e.stopPropagation();
              onResizeMouseDown(e, idx);
            }}
          />
        );
      })}

      {/* ── Shape center dot ── */}
      <circle
        cx={0} cy={0}
        r={2.5}
        fill="var(--selection-stroke)"
        opacity={0.6}
        style={{ pointerEvents: 'none' }}
      />
    </g>
  );
}
