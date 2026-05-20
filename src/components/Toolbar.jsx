import React, { useEffect } from 'react';

// ─── Inline SVG icons for each shape type ─────────────────────────────────
const ShapeIcons = {
  rect: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="2" y="4" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.6" fill="none"/>
    </svg>
  ),
  ellipse: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <ellipse cx="9" cy="9" rx="7" ry="5" stroke="currentColor" strokeWidth="1.6" fill="none"/>
    </svg>
  ),
  triangle: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <polygon points="9,2 16,16 2,16" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round"/>
    </svg>
  ),
  star: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <polygon
        points="9,1.5 10.7,6.5 16,6.5 11.6,9.8 13.4,14.8 9,11.5 4.6,14.8 6.4,9.8 2,6.5 7.3,6.5"
        stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinejoin="round"
      />
    </svg>
  ),
  line: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <line x1="2" y1="14" x2="16" y2="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
  text: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <text x="3" y="14" fontFamily="serif" fontSize="14" fill="currentColor" fontWeight="bold">T</text>
    </svg>
  ),
};

const SHAPES = [
  { type: 'rect',     label: 'Rect',  key: 'R' },
  { type: 'ellipse',  label: 'Oval',  key: 'O' },
  { type: 'triangle', label: 'Tri',   key: 'T' },
  { type: 'star',     label: 'Star',  key: 'S' },
  { type: 'line',     label: 'Line',  key: 'L' },
  { type: 'text',     label: 'Text',  key: 'X' },
];

// ─── Action icons ──────────────────────────────────────────────────────────
const UndoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M3 6H10C12.2 6 14 7.8 14 10S12.2 14 10 14H5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    <polyline points="3,3 3,6 6,6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const RedoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M13 6H6C3.8 6 2 7.8 2 10S3.8 14 6 14H11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    <polyline points="13,3 13,6 10,6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </svg>
);

const DeleteIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <polyline points="2,4 14,4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    <path d="M5,4V3a1,1 0 0,1 1-1h4a1,1 0 0,1 1,1V4M6,7v5M10,7v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    <rect x="3" y="4" width="10" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.6" fill="none"/>
  </svg>
);

// ─── Toolbar ──────────────────────────────────────────────────────────────
export default function Toolbar({
  onAddShape, onDelete, onUndo, onRedo, canUndo, canRedo, hasSelected,
}) {
  // Wire keyboard shortcuts for undo/redo emitted from Canvas.jsx
  useEffect(() => {
    const handleUndo = () => onUndo();
    const handleRedo = () => onRedo();
    document.addEventListener('editor:undo', handleUndo);
    document.addEventListener('editor:redo', handleRedo);
    return () => {
      document.removeEventListener('editor:undo', handleUndo);
      document.removeEventListener('editor:redo', handleRedo);
    };
  }, [onUndo, onRedo]);

  // Place new shapes at a visually pleasant default position
  const getDefaultCenter = (type) => {
    // Slightly randomized center so stacked shapes are visible
    const base = { x: 280 + Math.random() * 80, y: 220 + Math.random() * 80 };
    return base;
  };

  return (
    <aside className="toolbar">
      {/* ── Shape palette ── */}
      <div className="toolbar-group">
        {SHAPES.map(({ type, label, key }) => (
          <button
            key={type}
            className="tool-btn"
            title={`Add ${label} (${key})`}
            onClick={() => {
              const { x, y } = getDefaultCenter(type);
              onAddShape(type, x, y);
            }}
          >
            {ShapeIcons[type]}
            <span className="tool-label">{label}</span>
          </button>
        ))}
      </div>

      <div className="toolbar-sep" />

      {/* ── Edit actions ── */}
      <div className="toolbar-group">
        <button
          className="tool-btn action"
          title="Undo (⌘Z)"
          onClick={onUndo}
          disabled={!canUndo}
        >
          <UndoIcon />
          <span className="tool-label">Undo</span>
        </button>
        <button
          className="tool-btn action"
          title="Redo (⌘⇧Z)"
          onClick={onRedo}
          disabled={!canRedo}
        >
          <RedoIcon />
          <span className="tool-label">Redo</span>
        </button>
      </div>

      <div className="toolbar-sep" />

      <div className="toolbar-group">
        <button
          className="tool-btn danger"
          title="Delete selected (Del)"
          onClick={onDelete}
          disabled={!hasSelected}
        >
          <DeleteIcon />
          <span className="tool-label">Del</span>
        </button>
      </div>
    </aside>
  );
}
