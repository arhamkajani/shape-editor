import React, { useRef, useCallback, useEffect } from 'react';
import ShapeRenderer from './ShapeRenderer';
import SelectionOverlay from './SelectionOverlay';

// ─── Helpers ─────────────────────────────────────────────────────────────────
function deg2rad(d) { return (d * Math.PI) / 180; }

/** Rotate a 2D vector by angle (degrees). */
function rotateVec(x, y, angleDeg) {
  const r = deg2rad(angleDeg);
  return {
    x: x * Math.cos(r) - y * Math.sin(r),
    y: x * Math.sin(r) + y * Math.cos(r),
  };
}

/** Handle directions in local shape space (index 0-7 = TL,T,TR,R,BR,B,BL,L). */
const HANDLE_DIRS = [
  [-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]
];

const RESIZE_CURSORS = [
  'nwse-resize','ns-resize','nesw-resize','ew-resize',
  'nwse-resize','ns-resize','nesw-resize','ew-resize',
];

// ─── Canvas ──────────────────────────────────────────────────────────────────
export default function Canvas({
  shapes, selectedId, onSelect, onUpdateShape, onCommitShape, onAddShape, onDelete,
}) {
  const svgRef = useRef(null);

  /**
   * dragRef holds ephemeral drag state that must NOT cause re-renders mid-drag.
   * It is committed to React state only on mouseup.
   */
  const dragRef = useRef(null);

  // Return mouse position relative to the SVG element
  const getSVGPos = useCallback((e) => {
    const rect = svgRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  // ── Pointer down: start a drag operation ─────────────────────────────────
  const startDrag = useCallback((e, shapeId, interactionType, handleIndex = -1) => {
    e.stopPropagation();
    const shape = shapes.find(s => s.id === shapeId);
    if (!shape) return;
    const pos = getSVGPos(e);
    dragRef.current = {
      type: interactionType,   // 'move' | 'resize' | 'rotate'
      shapeId,
      handleIndex,
      startMouseX: pos.x,
      startMouseY: pos.y,
      snapshot: { ...shape },  // immutable start-of-drag snapshot
    };
    onSelect(shapeId);
  }, [shapes, getSVGPos, onSelect]);

  // ── Mouse move: compute and apply transformation ──────────────────────────
  const handleMouseMove = useCallback((e) => {
    const d = dragRef.current;
    if (!d) return;

    const pos = getSVGPos(e);
    const dx = pos.x - d.startMouseX;
    const dy = pos.y - d.startMouseY;
    const s = d.snapshot; // start-of-drag shape

    if (d.type === 'move') {
      onUpdateShape(d.shapeId, { cx: s.cx + dx, cy: s.cy + dy });
      return;
    }

    if (d.type === 'rotate') {
      // Angle from shape center to current mouse position
      const angleRad = Math.atan2(pos.y - s.cy, pos.x - s.cx);
      const angleDeg = (angleRad * 180) / Math.PI + 90; // +90 because handle is above center
      onUpdateShape(d.shapeId, { rotation: angleDeg });
      return;
    }

    if (d.type === 'resize') {
      const [hx, hy] = HANDLE_DIRS[d.handleIndex];

      // 1. Convert screen-space delta to shape-local space (undo shape rotation)
      const local = rotateVec(dx, dy, -s.rotation);

      // 2. In local space: handle starts at (hx*w/2, hy*h/2), anchor at opposite
      const startLocalHX = hx * s.w / 2;
      const startLocalHY = hy * s.h / 2;
      const anchorLocalX = -hx * s.w / 2;
      const anchorLocalY = -hy * s.h / 2;

      // 3. New handle position in local space
      const newLocalHX = startLocalHX + local.x;
      const newLocalHY = startLocalHY + local.y;

      // 4. New dimensions (midpoint of new handle + anchor = new local center offset)
      let newW = s.w, newH = s.h;
      let localCxOff = 0, localCyOff = 0;

      if (hx !== 0) {
        newW = Math.max(20, Math.abs(newLocalHX - anchorLocalX));
        localCxOff = (newLocalHX + anchorLocalX) / 2;
      }
      if (hy !== 0) {
        newH = Math.max(20, Math.abs(newLocalHY - anchorLocalY));
        localCyOff = (newLocalHY + anchorLocalY) / 2;
      }

      // 5. Convert local center offset back to world space (apply shape rotation)
      const worldOff = rotateVec(localCxOff, localCyOff, s.rotation);
      onUpdateShape(d.shapeId, {
        w: newW,
        h: newH,
        cx: s.cx + worldOff.x,
        cy: s.cy + worldOff.y,
      });
    }
  }, [getSVGPos, onUpdateShape]);

  // ── Mouse up: commit the drag to undo history ────────────────────────────
  const handleMouseUp = useCallback(() => {
    const d = dragRef.current;
    if (!d) return;
    // Grab current (post-drag) shape from the live shapes array would require
    // a ref to shapes — instead we let App merge via UPDATE (already applied).
    // We just need to push the pre-drag snapshot into undo history.
    const shape = shapes.find(s => s.id === d.shapeId);
    if (shape) {
      onCommitShape(d.shapeId, shape, d.snapshot);
    }
    dragRef.current = null;
  }, [shapes, onCommitShape]);

  // ── Keyboard shortcuts ──────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Delete' || e.key === 'Backspace') onDelete();
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        // App handles via toolbar; we could dispatch here too, but
        // keyboard undo is wired via App.jsx → useReducer.
        // For now, dispatch a custom event that App will pick up.
        document.dispatchEvent(new CustomEvent('editor:undo'));
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('editor:redo'));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onDelete]);

  // ── Double-click on canvas to add a rectangle ─────────────────────────
  const handleCanvasDblClick = useCallback((e) => {
    if (e.target !== svgRef.current && e.target.dataset.canvas !== 'true') return;
    const pos = getSVGPos(e);
    onAddShape('rect', pos.x, pos.y);
  }, [getSVGPos, onAddShape]);

  const handleCanvasClick = useCallback((e) => {
    if (e.target === svgRef.current || e.target.dataset.canvas === 'true') {
      onSelect(null);
    }
  }, [onSelect]);

  const selectedShape = shapes.find(s => s.id === selectedId);

  return (
    <div className="canvas-wrap">
      <svg
        ref={svgRef}
        className="canvas-svg"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleCanvasClick}
        onDoubleClick={handleCanvasDblClick}
        style={{ cursor: dragRef.current ? 'grabbing' : 'default' }}
      >
        {/* Background hit area */}
        <rect
          x="0" y="0" width="100%" height="100%"
          fill="transparent"
          data-canvas="true"
        />

        {/* Render shapes bottom-to-top */}
        {shapes.map(shape => (
          <ShapeRenderer
            key={shape.id}
            shape={shape}
            isSelected={shape.id === selectedId}
            onMouseDown={(e) => startDrag(e, shape.id, 'move')}
            onClick={(e) => { e.stopPropagation(); onSelect(shape.id); }}
          />
        ))}

        {/* Selection overlay on top of everything */}
        {selectedShape && (
          <SelectionOverlay
            shape={selectedShape}
            onResizeMouseDown={(e, idx) => startDrag(e, selectedShape.id, 'resize', idx)}
            onRotateMouseDown={(e) => startDrag(e, selectedShape.id, 'rotate')}
            resizeCursors={RESIZE_CURSORS}
          />
        )}
      </svg>

      <div className="canvas-hint">
        double-click canvas to add rect · drag shapes to move · ⌘Z / ⌘⇧Z to undo/redo
      </div>
    </div>
  );
}
