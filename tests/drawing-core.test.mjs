import test from "node:test";
import assert from "node:assert/strict";
import { clampDrawingZoom, normalizeDrawingView, snapDrawingPoint, moveDrawingShape, resizeDrawingShape, DRAWING_HISTORY_LIMIT, serializeDrawingSvg, validateDrawingShape } from "../plugins/icon-studio/drawing-core.js";

test("drawing shapes serialize as colored SVG primitives", () => {
  const shapes = [
    { id: "shape-1", type: "rect", x: 4, y: 8, width: 100, height: 60, fill: "#29cdbb", stroke: "#123b3a", strokeWidth: 4 },
    { id: "shape-2", type: "ellipse", x: 20, y: 30, width: 40, height: 24, fill: "#ffffff", stroke: "#000000", strokeWidth: 1 },
    { id: "shape-3", type: "line", x1: 0, y1: 2, x2: 16, y2: 24, fill: "#ffffff", stroke: "#ff0000", strokeWidth: 2 },
  ];
  const svg = serializeDrawingSvg(shapes);
  assert.match(svg, /<rect .*fill="#29cdbb"/);
  assert.match(svg, /<ellipse .*cx="40" cy="42" rx="20" ry="12"/);
  assert.match(svg, /<line .*x1="0" y1="2" x2="16" y2="24"/);
  assert.match(svg, /viewBox="0 0 512 512"/);
  assert.ok(shapes.every(validateDrawingShape));
});

test("invalid shape data cannot be exported", () => {
  assert.throws(() => serializeDrawingSvg([{ id: "shape-1", type: "rect", x: 0, y: 0, width: 2, height: 3, fill: "url(javascript:bad)", stroke: "#000000", strokeWidth: 1 }]));
  assert.throws(() => serializeDrawingSvg([{ id: "shape-1", type: "path", d: "M0 0" }]));
});

test("transparent shapes, freehand paths and escaped text remain safe SVG", () => {
  const svg = serializeDrawingSvg([
    { id: "shape-1", type: "rect", x: 0, y: 0, width: 40, height: 20, fill: "none", stroke: "#123456", strokeWidth: 2 },
    { id: "shape-2", type: "path", x: 2, y: 3, d: "M 0 0 L 8 9", fill: "none", stroke: "#ffffff", strokeWidth: 3 },
    { id: "shape-3", type: "text", x: 10, y: 20, text: "A < B & \"C\"", fontSize: 18, fill: "#ffffff", stroke: "none", strokeWidth: 0 },
  ]);
  assert.match(svg, /fill="none"/);
  assert.match(svg, /<path .*d="M 0 0 L 8 9"/);
  assert.match(svg, /A &lt; B &amp; &quot;C&quot;/);
  assert.throws(() => serializeDrawingSvg([{ id: "shape-1", type: "text", x: 0, y: 10, text: "bad\u0001text", fontSize: 14, fill: "#ffffff", stroke: "none", strokeWidth: 0 }]));
});

test("drawing zoom is bounded and undo capacity is ten snapshots", () => {
  assert.equal(clampDrawingZoom(99), 2);
  assert.equal(clampDrawingZoom(0.1), 0.5);
  assert.equal(clampDrawingZoom(1.4), 1.4);
  assert.equal(DRAWING_HISTORY_LIMIT, 10);
});

test('view preferences are bounded and do not affect exported geometry', () => {
  assert.deepEqual(normalizeDrawingView({grid:false,snap:true,spacing:8,size:2,zoom:1.5}),{grid:false,snap:true,spacing:8,size:2,zoom:1.5});
  assert.deepEqual(normalizeDrawingView(null),{grid:true,snap:false,spacing:16,size:1,zoom:1});
  assert.equal(normalizeDrawingView({spacing:0,size:99}).spacing,16);
  assert.equal(normalizeDrawingView({spacing:3,size:99}).size,1);
  const svg=serializeDrawingSvg([]);
  assert.match(svg,/width="512" height="512"/);
  assert.doesNotMatch(svg,/pattern|grid|handle/);
});
test('snap handles off-grid and boundary points with the same SVG coordinates at any display size', () => {
  assert.deepEqual(snapDrawingPoint({x:19,y:43},16),{x:16,y:48});
  assert.deepEqual(snapDrawingPoint({x:-9,y:700},8),{x:0,y:512});
  assert.deepEqual(snapDrawingPoint({x:19.5,y:43.25},16,false),{x:19.5,y:43.25});
});
test('moving snaps the shape anchor without cumulative rounding or changing dimensions', () => {
  const shape={id:'shape-1',type:'rect',x:3,y:7,width:30,height:20,fill:'#ffffff',stroke:'#000000',strokeWidth:1};
  const moved=moveDrawingShape(shape,20,20,16,true);
  assert.equal(moved.x,16);assert.equal(moved.y,32);assert.equal(moved.width,30);
  assert.equal(shape.x,3);
  const line={...shape,type:'line',x1:490,y1:480,x2:510,y2:500};
  const bounded=moveDrawingShape(line,50,50,16,true);
  assert.equal(bounded.x2-bounded.x1,20);assert.equal(bounded.y2-bounded.y1,20);
  assert.ok(bounded.x2<=512 && bounded.y2<=512);
});
test('corner and endpoint resize snaps while retaining the opposite corner', () => {
  const shape={id:'shape-1',type:'ellipse',x:16,y:32,width:64,height:80,fill:'#ffffff',stroke:'#000000',strokeWidth:1};
  assert.deepEqual(resizeDrawingShape(shape,'se',{x:109,y:143},16,true),{...shape,width:96,height:112});
  const crossed=resizeDrawingShape(shape,'nw',{x:100,y:130},16,true);
  assert.equal(crossed.x,80);assert.equal(crossed.y,112);assert.equal(crossed.width,16);assert.equal(crossed.height,16);
  const line={...shape,type:'line',x1:16,y1:32,x2:80,y2:112};
  const resized=resizeDrawingShape(line,'end',{x:110,y:139},16,true);
  assert.equal(resized.x1,16);assert.equal(resized.x2,112);assert.equal(resized.y2,144);
  assert.ok(validateDrawingShape(resized));
});
