# ShapeEdit — React Graphic Object Editor

A lightweight browser-based shape editor. Add, move, resize, rotate, and restyle basic SVG shapes on an interactive canvas.

---

## Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/shape-editor.git
cd shape-editor
npm install
npm run dev
```

Open **http://localhost:5173** in any modern desktop browser (Chrome, Firefox, Safari).

```bash
npm run build   # production build → dist/
npm run preview # preview the production build locally
```

> Requires Node.js ≥ 18.

---

## Problem Statement

Build a "micro design tool" — not Figma, but something more useful than a static page. Users need to be able to manipulate graphic objects: move them, resize them, rotate them, change their colours. The interaction has to feel right: handles that track the shape, rotation that pivots around the center, resize that doesn't break when the shape is already rotated.

The real challenge isn't rendering shapes — SVG does that for free. The challenge is making the *interactions* correct, especially the resize-while-rotated case where naive screen-space math produces drift and distortion.

---

## Methodology

### Why SVG instead of `<canvas>`

My first instinct was `<canvas>`, but I switched to SVG early on. With canvas you have to manually implement hit-testing — track every shape's bounding box, check mouse coordinates against each one on every click. With SVG, each shape is a real DOM element, so `onMouseDown` just works. The selection handles live inside the same `<g transform="...">` group as the shape, so they automatically follow position and rotation without any extra coordinate math on the render side.

The tradeoff is that SVG gets slow past a few hundred elements. For this scope that's irrelevant, and the DX advantage is significant.

### State: `useReducer` with a deliberate update/commit split

The biggest state design decision was how to handle undo during drag operations. The naive approach — push to history on every `mousemove` — would mean ⌘Z undoes one pixel of movement instead of the whole drag. That's broken.

I split mutation into two actions:

- `UPDATE_SHAPE` — applied on every `mousemove`, never touches history
- `COMMIT_SHAPE` — fired on `mouseup`, pushes the pre-drag snapshot to the undo stack

This means one drag = one undo entry, which is what users expect. I also separated `PROP_CHANGE` (properties panel edits) from `UPDATE_SHAPE` so that changing a colour via the panel always goes into history, even though it's technically the same state field.

### Drag state in a `ref`, not `useState`

During a drag, `mousemove` fires dozens of times per second. Storing drag state in `useState` would trigger a full React re-render on every mouse movement, even before the shape position updates. I store the drag context — start position, shape snapshot, which handle — in a `useRef` instead. Only the `dispatch` call (which updates the actual shape array) causes a re-render. This keeps the canvas snappy even with multiple shapes on screen.

### The resize math

This was the part that took the most careful thought. Resizing a non-rotated shape is straightforward. A rotated shape is harder: the handles are visually at rotated positions, so dragging them in screen space produces the wrong result if you apply the delta directly to width/height.

The fix is to work in shape-local space:

1. Convert the screen-space mouse delta to local space by rotating it by `-shape.rotation`
2. Compute new width/height from the local delta and the fixed anchor (the handle diagonally opposite to the one being dragged)
3. Compute the new local center (midpoint of new handle + anchor)
4. Rotate that center offset back to world space by `+shape.rotation` to get the new `cx/cy`

I traced this by hand for 0°, 45°, and 90° rotation cases before trusting the code. At 90° a horizontal mouse drag should change height, not width — and it does.

```js
// screen delta → local space
const local = rotateVec(dx, dy, -shape.rotation);

// new handle position in local space
const newLocalH = { x: hx * w/2 + local.x, y: hy * h/2 + local.y };
const anchor    = { x: -hx * w/2,           y: -hy * h/2 };

// dimensions from the span between new handle and its anchor
const newW = Math.max(20, Math.abs(newLocalH.x - anchor.x));  // if hx !== 0
const newH = Math.max(20, Math.abs(newLocalH.y - anchor.y));  // if hy !== 0

// center shifts by the midpoint of new handle + anchor, rotated back to world
const localOffset = { x: (newLocalH.x + anchor.x)/2, y: (newLocalH.y + anchor.y)/2 };
const worldOffset = rotateVec(localOffset.x, localOffset.y, shape.rotation);
```

### Layer ordering

SVG uses the painter's model — later elements in the DOM are drawn on top. So z-order is just array order: shapes are rendered with `.map()` and the last one in the array is visually on top. The "Bring to Front" button moves a shape to the end of the array; "Send to Back" moves it to index 0. No CSS `z-index` needed or involved — that's a DOM/HTML concept, not an SVG one.

---

## UI Decisions

A few choices that were deliberate rather than default:

**Double-click canvas to add a shape.** The toolbar buttons place shapes at a randomised canvas position, which is fine but imprecise. Adding double-click-to-place felt like the more natural gesture and took about ten lines to add — worth it.

**Rotation handle sits 28px above the bounding box.** I tried 16px first; it was too easy to grab accidentally when trying to hit the top resize handle. 28px gives enough separation that the two interactions feel distinct.

**`mouseLeave` on the SVG commits the drag.** If the cursor leaves the canvas mid-drag (into the properties panel, say), the drag commits rather than cancelling. Some tools cancel instead. I chose commit because losing a large move because you drifted into the sidebar felt worse than committing it slightly early.

**Properties panel uses numeric inputs for X/Y/W/H alongside the drag handles.** Drag handles are fast but imprecise. If you need a shape exactly 120px wide at exactly x=400, you shouldn't have to eyeball it. Both inputs and handles update the same state so they stay in sync.

**Colour palette swatches alongside the colour picker.** The OS colour picker is accurate but slow to navigate. The swatches cover the most common fills in two clicks.

---

## Supported Shapes & Modifications

| Shape | Move | Resize | Rotate | Fill | Stroke | Opacity | Layer |
|-------|:----:|:------:|:------:|:----:|:------:|:-------:|:-----:|
| Rectangle | ✓ | 8 handles | ✓ | ✓ | ✓ | ✓ | ✓ |
| Ellipse | ✓ | 8 handles | ✓ | ✓ | ✓ | ✓ | ✓ |
| Triangle | ✓ | 8 handles | ✓ | ✓ | ✓ | ✓ | ✓ |
| Star | ✓ | 8 handles | ✓ | ✓ | ✓ | ✓ | ✓ |
| Line | ✓ | length only | ✓ | — | colour + width | ✓ | ✓ |
| Text | ✓ | 8 handles | ✓ | text colour | ✓ | ✓ | ✓ |

Text shapes also expose: content string, font size. Star shapes use a fixed inner-radius ratio (42% of outer).

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Del` / `Backspace` | Delete selected shape |
| `⌘Z` / `Ctrl+Z` | Undo |
| `⌘⇧Z` / `Ctrl+Y` | Redo |
| Double-click canvas | Add rectangle at cursor |

---

## Project Structure

```
src/
├── App.jsx               # useReducer state machine + top-level layout
├── styles.css            # all styles — CSS variables, grid, controls
└── components/
    ├── Canvas.jsx         # SVG element, all pointer events, drag/resize/rotate logic
    ├── ShapeRenderer.jsx  # renders one shape (rect/ellipse/triangle/star/line/text)
    ├── SelectionOverlay.jsx  # dashed outline + 8 resize handles + rotation handle
    ├── Toolbar.jsx        # shape buttons + undo/redo/delete
    └── PropertiesPanel.jsx   # numeric inputs, colour pickers, layer controls
```

Canvas owns all interaction logic. The other components are presentational — they receive props and fire callbacks, no internal state beyond what React gives you for free.

---

## AI Tool Usage & What I Actually Verified

I used **Claude** as a coding assistant throughout this project. Being straight about what that means in practice:

**What AI helped with:**
- Initial component scaffolding and the `useReducer` action shapes
- The SVG star polygon point formula
- CSS variable structure and the grid layout
- First draft of this README

**What I worked through myself or had to correct:**

The resize math was wrong in the first AI-generated version — it applied the mouse delta directly in screen space without accounting for rotation. I caught this by testing a 45°-rotated rectangle and watching the handles slide away from the mouse cursor. I rewrote that section after working through the local-space transform on paper.

The undo history was also naive initially — every `mousemove` was pushing to the stack. I restructured the reducer to split `UPDATE_SHAPE` (no history) from `COMMIT_SHAPE` (pushes pre-drag snapshot) after realising ⌘Z was undoing single pixels of movement.

The `mouseLeave` behaviour (commit on canvas exit) was my own addition — the original had a bug where dragging into the properties panel left the drag state "stuck" until the next click.

I also adjusted the visual design throughout: rotation handle offset, colour palette choices, the canvas hint bar at the bottom, and the two-column grid layout in the properties panel for position/size inputs.

I'm comfortable explaining any part of the codebase because I read and tested all of it, not just the parts I wrote.

---

## Known Issues

1. **Text has no inline editing.** You edit text content in the properties panel, not by double-clicking the shape on canvas. Inline SVG text editing via `<foreignObject>` is a real complexity — descoped for now.

2. **No multi-selection.** One shape at a time. Group transforms would require tracking a selection set and applying deltas to all members simultaneously — meaningful extra work.

3. **No canvas pan/zoom.** If you place shapes beyond the viewport there's no way to navigate to them. Adding pan (middle-click drag) and zoom (scroll wheel) is straightforward but felt out of scope for a first version.

4. **Star inner radius is fixed.** The 5-point star always uses 42% inner radius. There's no slider to adjust pointiness.

5. **Resize on heavily-rotated edge handles has a minor snap.** When a shape is near ±90° and you drag a top/bottom edge handle horizontally, the dimension can briefly try to go negative before the `Math.max(20, …)` clamp catches it. The shape snaps to minimum width rather than flipping, which is correct but slightly abrupt.
