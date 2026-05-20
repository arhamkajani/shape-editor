import React, { useReducer, useCallback } from 'react';
import Canvas from './components/Canvas';
import Toolbar from './components/Toolbar';
import PropertiesPanel from './components/PropertiesPanel';

// ─── Shape factory ────────────────────────────────────────────────────────────
let _id = 1;
function uid() { return `s${_id++}`; }

const SHAPE_DEFAULTS = {
  rect:     { w: 140, h: 90,  fill: '#4f9cf9', stroke: '#2563eb', strokeWidth: 2 },
  ellipse:  { w: 130, h: 90,  fill: '#a78bfa', stroke: '#7c3aed', strokeWidth: 2 },
  triangle: { w: 110, h: 110, fill: '#34d399', stroke: '#059669', strokeWidth: 2 },
  star:     { w: 110, h: 110, fill: '#fb923c', stroke: '#ea580c', strokeWidth: 2 },
  line:     { w: 140, h: 0,   fill: 'none',    stroke: '#f472b6', strokeWidth: 3 },
  text:     { w: 160, h: 44,  fill: '#f0f0f0', stroke: 'none',   strokeWidth: 0, text: 'Edit me', fontSize: 24 },
};

function createShape(type, cx, cy) {
  const defs = SHAPE_DEFAULTS[type];
  return {
    id: uid(),
    type,
    cx, cy,
    rotation: 0,
    opacity: 1,
    ...defs,
  };
}

// ─── Reducer ─────────────────────────────────────────────────────────────────
const MAX_HISTORY = 40;

function editorReducer(state, action) {
  switch (action.type) {

    case 'ADD_SHAPE': {
      const shape = createShape(action.shapeType, action.cx, action.cy);
      const shapes = [...state.shapes, shape];
      return {
        ...state,
        shapes,
        selectedId: shape.id,
        past: [...state.past.slice(-MAX_HISTORY), state.shapes],
        future: [],
      };
    }

    case 'UPDATE_SHAPE': {
      // Lightweight update (during drag) - doesn't push to history
      const shapes = state.shapes.map(s =>
        s.id === action.id ? { ...s, ...action.changes } : s
      );
      return { ...state, shapes };
    }

    case 'COMMIT_SHAPE': {
      // Commit after drag ends - push current pre-drag snapshot to history
      const shapes = state.shapes.map(s =>
        s.id === action.id ? { ...s, ...action.changes } : s
      );
      return {
        ...state,
        shapes,
        past: [...state.past.slice(-MAX_HISTORY), action.snapshot],
        future: [],
      };
    }

    case 'PROP_CHANGE': {
      // Property panel change - always goes to history
      const prev = state.shapes;
      const shapes = state.shapes.map(s =>
        s.id === action.id ? { ...s, ...action.changes } : s
      );
      return {
        ...state,
        shapes,
        past: [...state.past.slice(-MAX_HISTORY), prev],
        future: [],
      };
    }

    case 'SELECT': {
      return { ...state, selectedId: action.id };
    }

    case 'DELETE_SELECTED': {
      if (!state.selectedId) return state;
      const prev = state.shapes;
      const shapes = state.shapes.filter(s => s.id !== state.selectedId);
      return {
        ...state,
        shapes,
        selectedId: null,
        past: [...state.past.slice(-MAX_HISTORY), prev],
        future: [],
      };
    }

    case 'MOVE_Z': {
      const idx = state.shapes.findIndex(s => s.id === action.id);
      if (idx === -1) return state;
      const prev = state.shapes;
      const shapes = [...state.shapes];
      let target = idx;
      if (action.dir === 'up')    target = Math.min(idx + 1, shapes.length - 1);
      if (action.dir === 'down')  target = Math.max(idx - 1, 0);
      if (action.dir === 'front') target = shapes.length - 1;
      if (action.dir === 'back')  target = 0;
      if (target === idx) return state;
      const [shape] = shapes.splice(idx, 1);
      shapes.splice(target, 0, shape);
      return {
        ...state,
        shapes,
        past: [...state.past.slice(-MAX_HISTORY), prev],
        future: [],
      };
    }

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const past = [...state.past];
      const snapshot = past.pop();
      return {
        ...state,
        shapes: snapshot,
        past,
        future: [state.shapes, ...state.future.slice(0, MAX_HISTORY)],
        selectedId: null,
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const [snapshot, ...future] = state.future;
      return {
        ...state,
        shapes: snapshot,
        past: [...state.past.slice(-MAX_HISTORY), state.shapes],
        future,
        selectedId: null,
      };
    }

    default:
      return state;
  }
}

const INITIAL_STATE = {
  shapes: [
    { id: 's0', type: 'rect',    cx: 200, cy: 180, w: 160, h: 100, rotation: 0, opacity: 1, fill: '#4f9cf9', stroke: '#2563eb', strokeWidth: 2 },
    { id: 's-1', type: 'ellipse', cx: 420, cy: 240, w: 130, h: 90,  rotation: -12, opacity: 1, fill: '#a78bfa', stroke: '#7c3aed', strokeWidth: 2 },
    { id: 's-2', type: 'star',    cx: 310, cy: 370, w: 110, h: 110, rotation: 5, opacity: 1, fill: '#fb923c', stroke: '#ea580c', strokeWidth: 2 },
  ],
  selectedId: null,
  past: [],
  future: [],
};

// ─── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [state, dispatch] = useReducer(editorReducer, INITIAL_STATE);

  const addShape = useCallback((type, cx, cy) => {
    dispatch({ type: 'ADD_SHAPE', shapeType: type, cx, cy });
  }, []);

  const updateShape = useCallback((id, changes) => {
    dispatch({ type: 'UPDATE_SHAPE', id, changes });
  }, []);

  const commitShape = useCallback((id, changes, snapshot) => {
    dispatch({ type: 'COMMIT_SHAPE', id, changes, snapshot });
  }, []);

  const changeProp = useCallback((id, changes) => {
    dispatch({ type: 'PROP_CHANGE', id, changes });
  }, []);

  const select = useCallback((id) => {
    dispatch({ type: 'SELECT', id });
  }, []);

  const deleteSelected = useCallback(() => {
    dispatch({ type: 'DELETE_SELECTED' });
  }, []);

  const moveZ = useCallback((id, dir) => {
    dispatch({ type: 'MOVE_Z', id, dir });
  }, []);

  const undo = useCallback(() => dispatch({ type: 'UNDO' }), []);
  const redo = useCallback(() => dispatch({ type: 'REDO' }), []);

  const selectedShape = state.shapes.find(s => s.id === state.selectedId) ?? null;

  return (
    <div className="app">
      <header className="header">
        <div className="header-logo">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <rect x="1" y="1" width="7" height="7" fill="var(--accent)" rx="1"/>
            <circle cx="13.5" cy="4.5" r="3.5" fill="var(--blue)"/>
            <polygon points="1,17 9,10 17,17" fill="var(--green)" opacity="0.8"/>
          </svg>
          ShapeEdit
        </div>
        <div className="header-divider"/>
        <span className="header-title">canvas · {state.shapes.length} object{state.shapes.length !== 1 ? 's' : ''}</span>
        <div className="header-right">
          <span className="header-hint">
            drag=move · corner=resize · ⊙=rotate · del=delete
          </span>
        </div>
      </header>

      <Toolbar
        onAddShape={addShape}
        onDelete={deleteSelected}
        onUndo={undo}
        onRedo={redo}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        hasSelected={!!state.selectedId}
      />

      <Canvas
        shapes={state.shapes}
        selectedId={state.selectedId}
        onSelect={select}
        onUpdateShape={updateShape}
        onCommitShape={commitShape}
        onAddShape={addShape}
        onDelete={deleteSelected}
      />

      <PropertiesPanel
        shape={selectedShape}
        onChange={changeProp}
        onMoveZ={moveZ}
      />
    </div>
  );
}
