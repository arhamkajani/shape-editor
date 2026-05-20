import React from 'react';

/** Compute SVG polygon points for a 5-pointed star centered at origin. */
function starPoints(outerR, innerR, pts = 5) {
  const result = [];
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / pts - Math.PI / 2;
    result.push(`${(r * Math.cos(angle)).toFixed(2)},${(r * Math.sin(angle)).toFixed(2)}`);
  }
  return result.join(' ');
}

/**
 * Renders a single shape as SVG elements.
 * Each shape is positioned at its center (cx, cy) and rotated around that center.
 */
export default function ShapeRenderer({ shape, isSelected, onMouseDown, onClick }) {
  const { id, type, cx, cy, w, h, rotation, fill, stroke, strokeWidth, opacity } = shape;

  const hw = w / 2;
  const hh = h / 2;
  const transform = `translate(${cx}, ${cy}) rotate(${rotation})`;

  const commonProps = {
    fill,
    stroke: stroke === 'none' ? 'none' : stroke,
    strokeWidth,
    opacity,
    style: { cursor: 'move' },
    onMouseDown,
    onClick,
  };

  // Subtle highlight ring when hovered (not selected — selection overlay handles that)
  const hoverRing = isSelected ? null : (
    <g>
      <rect
        x={-hw - 3} y={-hh - 3}
        width={w + 6} height={h + 6}
        fill="none"
        stroke="transparent"
        strokeWidth={6}
        style={{ cursor: 'move', pointerEvents: 'all' }}
        onMouseDown={onMouseDown}
        onClick={onClick}
      />
    </g>
  );

  let shapeEl = null;

  switch (type) {
    case 'rect':
      shapeEl = (
        <rect
          x={-hw} y={-hh}
          width={w} height={h}
          rx={4} ry={4}
          {...commonProps}
        />
      );
      break;

    case 'ellipse':
      shapeEl = (
        <ellipse
          cx={0} cy={0}
          rx={hw} ry={hh}
          {...commonProps}
        />
      );
      break;

    case 'triangle':
      shapeEl = (
        <polygon
          points={`0,${-hh} ${hw},${hh} ${-hw},${hh}`}
          {...commonProps}
        />
      );
      break;

    case 'star':
      shapeEl = (
        <polygon
          points={starPoints(hw, hw * 0.42)}
          {...commonProps}
        />
      );
      break;

    case 'line':
      shapeEl = (
        <>
          {/* Invisible wide hit target */}
          <line
            x1={-hw} y1={0} x2={hw} y2={0}
            stroke="transparent"
            strokeWidth={Math.max(strokeWidth, 12)}
            style={{ cursor: 'move' }}
            onMouseDown={onMouseDown}
            onClick={onClick}
          />
          <line
            x1={-hw} y1={0} x2={hw} y2={0}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            opacity={opacity}
            style={{ cursor: 'move', pointerEvents: 'none' }}
          />
        </>
      );
      break;

    case 'text':
      shapeEl = (
        <>
          {/* Hit area */}
          <rect
            x={-hw} y={-hh}
            width={w} height={h}
            fill={fill === 'none' ? 'transparent' : fill}
            fillOpacity={fill === 'none' ? 0.01 : opacity}
            rx={2}
            style={{ cursor: 'move' }}
            onMouseDown={onMouseDown}
            onClick={onClick}
          />
          <text
            x={0} y={0}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={shape.fontSize ?? 24}
            fontFamily="'Oxanium', sans-serif"
            fontWeight="600"
            fill={fill}
            stroke={stroke === 'none' ? 'none' : stroke}
            strokeWidth={strokeWidth}
            opacity={opacity}
            style={{ cursor: 'move', userSelect: 'none', pointerEvents: 'none' }}
            letterSpacing="0.02em"
          >
            {shape.text ?? 'Text'}
          </text>
        </>
      );
      break;

    default:
      shapeEl = (
        <rect x={-hw} y={-hh} width={w} height={h} {...commonProps} />
      );
  }

  return (
    <g transform={transform} data-shape-id={id}>
      {shapeEl}
      {type !== 'line' && type !== 'text' && hoverRing}
    </g>
  );
}
