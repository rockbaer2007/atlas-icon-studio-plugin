export const DRAWING_HISTORY_LIMIT = 10;

const COLOR = /^#[\da-f]{6}$/i;
const ID = /^shape-\d+$/;
const finite = (value) => Number.isFinite(value);

export function validateDrawingShape(shape) {
  if (!shape || !ID.test(shape.id) || !["line", "rect", "ellipse", "path", "text"].includes(shape.type)) return false;
  if (shape.matrix !== undefined && (!Array.isArray(shape.matrix) || shape.matrix.length !== 6 || !shape.matrix.every(Number.isFinite))) return false;
  if (shape.type === "text") return finite(shape.x) && finite(shape.y) && finite(shape.fontSize) && Number(shape.fontSize) >= 6 && Number(shape.fontSize) <= 128 && typeof shape.text === "string" && shape.text.length > 0 && shape.text.length <= 160 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(shape.text) && COLOR.test(shape.fill) && (shape.stroke === "none" || COLOR.test(shape.stroke)) && finite(shape.strokeWidth) && shape.strokeWidth >= 0 && shape.strokeWidth <= 32;
  const fields = shape.type === "line" ? ["x1", "y1", "x2", "y2"] : ["x", "y", ...(shape.type === "path" ? [] : ["width", "height"] )];
  if (!fields.every((key) => finite(shape[key]))) return false;
  if (!(shape.stroke === "none" || COLOR.test(shape.stroke)) || !finite(shape.strokeWidth) || shape.strokeWidth < 0 || shape.strokeWidth > 32) return false;
  if (shape.type === "path") return (shape.fill === undefined || shape.fill === "none" || COLOR.test(shape.fill)) && typeof shape.d === "string" && shape.d.length > 0 && shape.d.length <= 200000 && /^[MmZzLlHhVvCcSsQqTtAa0-9eE+.,\-\s]+$/.test(shape.d) && /[Mm]/.test(shape.d);
  if (shape.type !== "line" && !(shape.fill === "none" || COLOR.test(shape.fill))) return false;
  if (shape.type !== "line" && (Number(shape.width) < 0 || Number(shape.height) < 0)) return false;
  return true;
}

const escapeXml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");

export function serializeDrawingSvg(shapes, { width = 512, height = 512 } = {}) {
  if (!Array.isArray(shapes) || shapes.length>5000 || !shapes.every(validateDrawingShape) || new Set(shapes.map(shape=>shape.id)).size!==shapes.length) throw new TypeError("Invalid drawing");
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 4096 || height > 4096) throw new TypeError("Invalid dimensions");
  const body = shapes.map((shape) => {
    const common = `id="${shape.id}" stroke="${shape.stroke}" stroke-width="${Number(shape.strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"`;
    if (shape.type === "line") return `<line ${common} x1="${Number(shape.x1)}" y1="${Number(shape.y1)}" x2="${Number(shape.x2)}" y2="${Number(shape.y2)}"/>`;
    if (shape.type === "path") return `<path ${common} fill="${shape.fill ?? 'none'}" transform="translate(${Number(shape.x)} ${Number(shape.y)})${shape.matrix ? ` matrix(${shape.matrix.join(' ')})` : ''}" d="${shape.d}"/>`;
    if (shape.type === "text") return `<text ${common} fill="${shape.fill}" x="${Number(shape.x)}" y="${Number(shape.y)}" font-family="sans-serif" font-size="${Number(shape.fontSize)}">${escapeXml(shape.text)}</text>`;
    if (shape.type === "rect") return `<rect ${common} fill="${shape.fill}" x="${Number(shape.x)}" y="${Number(shape.y)}" width="${Number(shape.width)}" height="${Number(shape.height)}"/>`;
    return `<ellipse ${common} fill="${shape.fill}" cx="${Number(shape.x) + Number(shape.width) / 2}" cy="${Number(shape.y) + Number(shape.height) / 2}" rx="${Number(shape.width) / 2}" ry="${Number(shape.height) / 2}"/>`;
  }).join("\n  ");
  const metadata=escapeXml(JSON.stringify({kind:'atlas.drawing',schemaVersion:1,shapes}));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n<metadata id="atlas-drawing">${metadata}</metadata>\n${body ? `  ${body}\n` : ""}</svg>\n`;
}

export function validateDrawing(shapes) {
  if (!Array.isArray(shapes) || shapes.length > 5000 || !shapes.every(validateDrawingShape) || new Set(shapes.map(s => s.id)).size !== shapes.length) throw new TypeError('Invalid drawing');
  return structuredClone(shapes);
}

export function clampDrawingZoom(value) {
  return Math.min(2, Math.max(0.5, Number(value) || 1));
}

export function normalizeDrawingView(value = {}) {
  return { grid: value?.grid !== false, snap: value?.snap === true,
    spacing: [4, 8, 16, 32, 64].includes(Number(value?.spacing)) ? Number(value.spacing) : 16,
    size: Number(value?.size) === 2 ? 2 : 1, zoom: clampDrawingZoom(value?.zoom) };
}

export function snapDrawingPoint(point, spacing = 16, enabled = true) {
  const step = normalizeDrawingView({spacing}).spacing;
  const coordinate = value => Math.max(0, Math.min(512, enabled ? Math.round(value / step) * step : value));
  return {x: coordinate(point.x), y: coordinate(point.y)};
}

export function moveDrawingShape(shape, dx, dy, spacing = 16, snap = false) {
  const line = shape.type === 'line', x = line ? shape.x1 : shape.x, y = line ? shape.y1 : shape.y;
  const target = snapDrawingPoint({x:x + dx,y:y + dy},spacing,snap);
  const xs = line ? [shape.x1,shape.x2] : [shape.x,shape.x + (shape.width || 0)];
  const ys = line ? [shape.y1,shape.y2] : [shape.y,shape.y + (shape.height || 0)];
  const shiftX = Math.max(-Math.min(...xs),Math.min(512 - Math.max(...xs),target.x - x));
  const shiftY = Math.max(-Math.min(...ys),Math.min(512 - Math.max(...ys),target.y - y));
  const moved = {...shape};
  for (const key of line ? ['x1','x2'] : ['x']) moved[key] += shiftX;
  for (const key of line ? ['y1','y2'] : ['y']) moved[key] += shiftY;
  return moved;
}

export function resizeDrawingShape(shape, handle, point, spacing = 16, snap = false) {
  const p = snapDrawingPoint(point,spacing,snap), resized = {...shape};
  if (shape.type === 'line') {
    if (!['start','end'].includes(handle)) return resized;
    const end = handle === 'start' ? '1' : '2'; resized['x'+end] = p.x; resized['y'+end] = p.y;
  } else if (['rect','ellipse'].includes(shape.type) && ['nw','ne','sw','se'].includes(handle)) {
    const oppositeX = handle.includes('w') ? shape.x + shape.width : shape.x;
    const oppositeY = handle.includes('n') ? shape.y + shape.height : shape.y;
    resized.x = Math.min(oppositeX,p.x); resized.y = Math.min(oppositeY,p.y);
    resized.width = Math.abs(p.x - oppositeX); resized.height = Math.abs(p.y - oppositeY);
  }
  return resized;
}
