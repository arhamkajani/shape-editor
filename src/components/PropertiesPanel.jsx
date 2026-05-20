import React from 'react';

// ─── Preset colour palette ────────────────────────────────────────────────
const PALETTE = [
  '#4f9cf9','#a78bfa','#34d399','#fb923c','#f472b6',
  '#f59e0b','#ef4444','#22d3ee','#ffffff','#6b7280',
];

const STROKE_PALETTE = [
  '#2563eb','#7c3aed','#059669','#ea580c','#db2777',
  '#b45309','#b91c1c','#0891b2','#9ca3af','#1f2937',
];

// ─── Helpers ──────────────────────────────────────────────────────────────
function NumInput({ label, value, onChange, min, max, step = 1, unit = '' }) {
  return (
    <div className="control-row">
      <span className="control-label">{label}</span>
      <input
        className="control-input"
        type="number"
        value={Math.round(value * 10) / 10}
        min={min}
        max={max}
        step={step}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
        style={{ width: '72px' }}
      />
      {unit && <span className="control-value" style={{ fontSize: 9 }}>{unit}</span>}
    </div>
  );
}

function ColorRow({ label, value, onChange, palette }) {
  return (
    <>
      <div className="control-row">
        <span className="control-label">{label}</span>
        <input
          className="control-input"
          type="color"
          value={value === 'none' ? '#000000' : value}
          onChange={e => onChange(e.target.value)}
          style={{ width: '60px', height: 26 }}
        />
        <span className="control-value" style={{ fontSize: 9, width: 52, textAlign: 'right' }}>
          {value === 'none' ? 'none' : value.toUpperCase()}
        </span>
      </div>
      <div className="color-swatches" style={{ marginBottom: 8 }}>
        {palette.map(c => (
          <div
            key={c}
            className="color-swatch"
            style={{ background: c, boxShadow: value === c ? '0 0 0 2px var(--accent)' : undefined }}
            onClick={() => onChange(c)}
            title={c}
          />
        ))}
        <div
          className="color-swatch"
          style={{ background: 'transparent', border: '1px dashed var(--border-hi)' }}
          onClick={() => onChange('none')}
          title="None / transparent"
        >
          <svg viewBox="0 0 18 18" style={{ width: '100%', height: '100%' }}>
            <line x1="2" y1="2" x2="16" y2="16" stroke="#ef4444" strokeWidth="2"/>
          </svg>
        </div>
      </div>
    </>
  );
}

function SliderRow({ label, value, min = 0, max = 1, step = 0.01, onChange, display }) {
  return (
    <div className="control-row">
      <span className="control-label">{label}</span>
      <input
        className="control-input"
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ flex: 1 }}
      />
      <span className="control-value">{display ?? Math.round(value * 100) + '%'}</span>
    </div>
  );
}

// ─── Type badge icons ─────────────────────────────────────────────────────
const TYPE_LABELS = {
  rect: 'Rectangle', ellipse: 'Ellipse', triangle: 'Triangle',
  star: 'Star', line: 'Line', text: 'Text',
};

// ─── PropertiesPanel ──────────────────────────────────────────────────────
export default function PropertiesPanel({ shape, onChange, onMoveZ }) {
  if (!shape) {
    return (
      <aside className="props-panel">
        <div className="props-empty">
          <div className="props-empty-icon">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect x="4" y="4" width="12" height="12" rx="2" stroke="#3f3f3f" strokeWidth="1.5"/>
              <circle cx="26" cy="10" r="6" stroke="#3f3f3f" strokeWidth="1.5"/>
              <polygon points="4,32 14,22 24,32" stroke="#3f3f3f" strokeWidth="1.5" fill="none"/>
            </svg>
          </div>
          <p className="props-empty-text">
            Select a shape<br/>to inspect its properties
          </p>
        </div>
      </aside>
    );
  }

  const update = (changes) => onChange(shape.id, changes);
  const isLine = shape.type === 'line';
  const isText = shape.type === 'text';

  return (
    <aside className="props-panel">

      {/* ── Type badge ── */}
      <div className="props-section">
        <div className="shape-badge">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="var(--accent)">
            <circle cx="5" cy="5" r="4"/>
          </svg>
          {TYPE_LABELS[shape.type] ?? shape.type}
        </div>
      </div>

      {/* ── Position & Size ── */}
      <div className="props-section">
        <div className="props-section-title">Transform</div>

        <div className="control-grid-2">
          <div className="control-grid-item">
            <span className="control-label">X</span>
            <input
              className="control-input"
              type="number"
              value={Math.round(shape.cx)}
              step={1}
              onChange={e => update({ cx: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <div className="control-grid-item">
            <span className="control-label">Y</span>
            <input
              className="control-input"
              type="number"
              value={Math.round(shape.cy)}
              step={1}
              onChange={e => update({ cy: parseFloat(e.target.value) || 0 })}
            />
          </div>
        </div>

        {!isLine && (
          <div className="control-grid-2">
            <div className="control-grid-item">
              <span className="control-label">W</span>
              <input
                className="control-input"
                type="number"
                value={Math.round(shape.w)}
                min={10}
                step={1}
                onChange={e => update({ w: Math.max(10, parseFloat(e.target.value) || 10) })}
              />
            </div>
            <div className="control-grid-item">
              <span className="control-label">H</span>
              <input
                className="control-input"
                type="number"
                value={Math.round(shape.h)}
                min={10}
                step={1}
                onChange={e => update({ h: Math.max(10, parseFloat(e.target.value) || 10) })}
              />
            </div>
          </div>
        )}

        {isLine && (
          <NumInput
            label="Len"
            value={shape.w}
            min={10}
            step={1}
            unit="px"
            onChange={v => update({ w: Math.max(10, v) })}
          />
        )}

        <NumInput
          label="Rot"
          value={shape.rotation}
          min={-180}
          max={180}
          step={1}
          unit="°"
          onChange={v => update({ rotation: v })}
        />

        <SliderRow
          label="Opac"
          value={shape.opacity}
          onChange={v => update({ opacity: v })}
          display={Math.round(shape.opacity * 100) + '%'}
        />
      </div>

      {/* ── Appearance ── */}
      <div className="props-section">
        <div className="props-section-title">Appearance</div>

        {!isText && (
          <ColorRow
            label="Fill"
            value={shape.fill}
            onChange={v => update({ fill: v })}
            palette={PALETTE}
          />
        )}

        {isText && (
          <ColorRow
            label="Color"
            value={shape.fill}
            onChange={v => update({ fill: v })}
            palette={PALETTE}
          />
        )}

        <ColorRow
          label="Stroke"
          value={shape.stroke}
          onChange={v => update({ stroke: v })}
          palette={STROKE_PALETTE}
        />

        <SliderRow
          label="Stk W"
          value={shape.strokeWidth}
          min={0}
          max={12}
          step={0.5}
          onChange={v => update({ strokeWidth: v })}
          display={shape.strokeWidth + 'px'}
        />
      </div>

      {/* ── Text properties ── */}
      {isText && (
        <div className="props-section">
          <div className="props-section-title">Text</div>
          <div className="control-row">
            <span className="control-label">Text</span>
            <input
              className="control-input"
              type="text"
              value={shape.text ?? ''}
              onChange={e => update({ text: e.target.value })}
            />
          </div>
          <NumInput
            label="Size"
            value={shape.fontSize ?? 24}
            min={8}
            max={120}
            step={1}
            unit="px"
            onChange={v => update({ fontSize: v, h: Math.max(v * 1.5, 30) })}
          />
        </div>
      )}

      {/* ── Layer order ── */}
      <div className="props-section">
        <div className="props-section-title">Layer</div>
        <div className="z-order-btns">
          <button className="z-btn" onClick={() => onMoveZ(shape.id, 'front')} title="Bring to Front">
            ↑↑ Front
          </button>
          <button className="z-btn" onClick={() => onMoveZ(shape.id, 'back')} title="Send to Back">
            ↓↓ Back
          </button>
          <button className="z-btn" onClick={() => onMoveZ(shape.id, 'up')} title="Move Up">
            ↑ Up
          </button>
          <button className="z-btn" onClick={() => onMoveZ(shape.id, 'down')} title="Move Down">
            ↓ Down
          </button>
        </div>
      </div>

    </aside>
  );
}
