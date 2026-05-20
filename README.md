# ShapeEdit - React Graphic Object Editor

A lightweight browser-based shape editor. Add, move, resize, rotate, and restyle basic SVG shapes on an interactive canvas.

---

## Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/shape-editor.git
cd shape-editor
npm install
npm run dev
```

Once the dev server starts, it will print something like `Local: http://localhost:5173`.
Copy that URL and paste it into your browser — it won't work until `npm run dev` is running in the terminal.

```bash
npm run build   # production build to dist/
npm run preview # preview the production build locally
```

Requires Node.js 18 or later.

---

## Problem Statement

Build a "micro design tool" - not Figma, but something more useful than a static page. Users need to be able to manipulate graphic objects: move them, resize them, rotate them, change their colours. The interaction has to feel right, specifically resize has to work correctly when a shape is already rotated, because that's the case where naive screen-space math breaks down and the handles visibly drift away from your cursor.

---

## Methodology

### Why SVG instead of canvas

The `<canvas>` API gives you pixels, not elements. That means you have to manually implement hit-testing, track every shape's bounding box, and figure out which shape the user clicked on every time. With SVG, each shape is a real DOM node, so `onMouseDown` just works. The selection handles live inside the same `<g transform="...">` group as the shape, so they follow position and rotation automatically without any extra math on the render side.

SVG gets slow past a few hundred elements, but for this scope that doesn't matter.

### useReducer with an update/commit split

The tricky part of undo for a drag-based editor is granularity. If you push to the history stack on every `mousemove`, pressing undo steps back one pixel at a time. That's broken.

The fix is two separate reducer actions:

- `UPDATE_SHAPE` - applied on every `mousemove`, never touches history
- `COMMIT_SHAPE` - fires on `mouseup`, saves the pre-drag snapshot to the undo stack

So one drag gesture = one undo entry. `PROP_CHANGE` is separate again for panel edits, so changing a colour always goes into history too.

### Drag state in a ref, not useState

Storing drag context in `useState` would trigger a React re-render on every `mousemove`. Instead the drag state (start position, which handle, shape snapshot) lives in a `useRef`. Only the `dispatch` call causes a re-render. This keeps things snappy during drag.

### The resize math

Resizing a non-rotated shape is simple. A rotated shape is harder because the handles sit at rotated positions in screen space, so you can't just add the mouse delta to width and height directly.

The approach: convert the drag delta from screen space into shape-local space (by rotating it by `-shape.rotation`), do all the dimension math there, then rotate the resulting center offset back to world space before updating `cx` and `cy`. I verified this was working by rotating shapes to various angles and checking that handles stayed under the cursor throughout the drag.

```js
// screen delta into shape-local space
const local = rotateVec(dx, dy, -shape.rotation);

// anchor is the handle diagonally opposite the one being dragged
const newLocalH = { x: hx * w/2 + local.x, y: hy * h/2 + local.y };
const anchor    = { x: -hx * w/2,           y: -hy * h/2 };

const newW = Math.max(20, Math.abs(newLocalH.x - anchor.x));
const newH = Math.max(20, Math.abs(newLocalH.y - anchor.y));

// new center as midpoint of new handle + anchor, rotated back to world
const localOff  = { x: (newLocalH.x + anchor.x)/2, y: (newLocalH.y + anchor.y)/2 };
const worldOff  = rotateVec(localOff.x, localOff.y, shape.rotation);
```

### Layer ordering

SVG uses the painter's model. Later elements in the DOM are drawn on top, so z-order is just array position. Bring to Front moves a shape to the end of the array, Send to Back moves it to index 0. No CSS z-index involved - that's a DOM/HTML concept and doesn't apply inside SVG.

---

## UI Decisions

**Double-click canvas to place a shape.** The toolbar buttons drop shapes at a slightly randomised center position which is fine but imprecise. Double-clicking to place felt like the natural gesture for a canvas tool.

**Rotation handle sits 28px above the bounding box.** At 16px it was too easy to grab it accidentally when reaching for the top resize handle. 28px gives enough gap that the two interactions feel distinct.

**mouseLeave commits the drag rather than cancelling it.** If you drift into the properties panel mid-drag, the gesture commits. Some tools cancel instead. Losing a drag because you moved into a sidebar felt worse than committing it a pixel or two early.

**Properties panel has numeric inputs alongside the drag handles.** Handles are fast but imprecise. Both update the same state and stay in sync.

**Colour swatches alongside the OS colour picker.** The picker is accurate but slow. Swatches cover the common fills in two clicks.

---

## Supported Shapes and Modifications

| Shape | Move | Resize | Rotate | Fill | Stroke | Opacity | Layer |
|-------|:----:|:------:|:------:|:----:|:------:|:-------:|:-----:|
| Rectangle | yes | 8 handles | yes | yes | yes | yes | yes |
| Ellipse | yes | 8 handles | yes | yes | yes | yes | yes |
| Triangle | yes | 8 handles | yes | yes | yes | yes | yes |
| Star | yes | 8 handles | yes | yes | yes | yes | yes |
| Line | yes | length only | yes | no | colour + width | yes | yes |
| Text | yes | 8 handles | yes | text colour | yes | yes | yes |

Text shapes also expose content string and font size. Stars use a fixed inner-radius ratio.

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Del / Backspace | Delete selected shape |
| Cmd+Z / Ctrl+Z | Undo |
| Cmd+Shift+Z / Ctrl+Y | Redo |
| Double-click canvas | Add rectangle at cursor |

---

## Project Structure

```
src/
├── App.jsx                  - useReducer state + top-level layout
├── styles.css               - all styles, CSS variables, grid, controls
└── components/
    ├── Canvas.jsx            - SVG element, pointer events, drag/resize/rotate logic
    ├── ShapeRenderer.jsx     - renders one shape (rect/ellipse/triangle/star/line/text)
    ├── SelectionOverlay.jsx  - dashed outline, 8 resize handles, rotation handle
    ├── Toolbar.jsx           - shape buttons, undo/redo/delete
    └── PropertiesPanel.jsx   - numeric inputs, colour pickers, layer controls
```

Canvas owns all interaction logic. The other four components are purely presentational - they receive props and fire callbacks, no internal state of their own.

---

## AI Tool Usage and What I Verified

I used Claude to help write the initial scaffolding, the useReducer structure, the star polygon formula, and the CSS layout. 

A few things came out wrong and I had to fix them. The resize logic in the first version applied the mouse delta directly in screen space, which works fine until the shape is rotated - then the handles visibly slide away from the cursor. I went through the coordinate transform properly: convert the drag into local space, do the dimension math there, rotate the center offset back. That's in `handleMouseMove` in Canvas.jsx.

The undo stack was also naive out of the box. It was pushing a history entry on every `mousemove` which meant pressing undo stepped back one pixel at a time. I restructured the reducer around the update/commit split described above.

There was also a bug where dragging a shape outside the SVG boundary left the drag state active until the next click. I added `onMouseLeave` on the SVG to commit the drag on canvas exit.

Beyond those fixes I read through all of it and manually tested each interaction type before calling it done.

## Evaluation Dataset

Not applicable in the traditional sense. There is no dataset; The "inputs" are mouse gestures and the "outputs" are shape transformations rendered in the browser. Manual interaction testing served as the evaluation method.

## Evaluation Methods

I tested each interaction type manually across the three supported browsers (Chrome, Firefox, Safari):

- Move: dragged shapes to different positions and confirmed cx/cy updated in the properties panel
- Resize: dragged all 8 handles at 0°, 45°, and rotated angles, checked dimensions stayed correct and handles tracked the cursor
- Rotate: dragged the rotation handle through full circles, confirmed the shape followed
- Recolor: used both the colour picker and swatches, confirmed SVG fill/stroke updated immediately
- Undo/Redo: chained multiple actions and stepped back through them, confirmed each undo restored the correct prior state
- Layer order: stacked overlapping shapes and confirmed Bring to Front / Send to Back changed draw order
- Delete: selected and deleted shapes, confirmed selection cleared afterwards
- Text: changed content and font size in the panel, confirmed SVG re-rendered

## Experimental Results

All core interactions work as expected in Chrome, Firefox, and Safari on desktop. A few observations from testing:

- Resize on rotated shapes works correctly across angles. The local-space coordinate transform holds up.
- Undo granularity is per gesture (one entry per drag), not per pixel, which feels correct.
- The colour picker renders differently in Safari (small square swatch vs wider button in Chrome/Firefox) but functions the same.
- Line handles have a bug where corner handles accidentally add height to the line. Noted in Known Issues.
- Resize cursor hints do not rotate with the shape due to a CSS limitation. Also noted in Known Issues.

## Known Issues

**1. Line resize handles are partially broken.** All 8 handles render on a selected line, but only the left and right ones make sense. Dragging a corner handle on a line will accidentally give it a non-zero height, turning it into a thin rectangle. The fix would be to filter the handle list per shape type more carefully - the current filtering logic in SelectionOverlay.jsx has an off condition.

**2. Resize cursor icons do not rotate with the shape.** CSS cursor names like `nwse-resize` and `ns-resize` are fixed directions - there is no way to rotate them programmatically. So on a shape rotated 45 degrees, the cursor hints are wrong even though the resize itself works correctly. This is a browser/CSS limitation with no clean workaround.

**3. No inline text editing.** You change text content in the properties panel input, not by double-clicking the shape on canvas. That would need a `<foreignObject>` overlay or contenteditable handling and it was out of scope.

**4. No multi-selection.** One shape at a time.

**5. No canvas pan or zoom.** Shapes placed near the edges can be partially off-screen with no way to reach them.
