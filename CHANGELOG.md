# Changelog

## 0.1.20

- Open collection entries in the drawing editor, save new colored graphics and apply edits back to the collection.
- Refresh selection, thumbnails, preview and delete state after every collection change.
- Import common SVG primitives, curves and numeric transforms while retaining colors and strokes; report unsupported features instead of silently losing them.
- Embed validated editable shapes in own SVG exports for lossless re-import, including native text and primitives.
- Preserve the open drawing as a named draft before switching; schema-2 collection backups include the current workspace and saved drafts. Legacy schema-1 backups remain readable.
- Keep monochrome atlas: exports separate from colored graphics with an explicit confirmation. Preserve existing drawings, settings and icons.
- Verified the full exchange, reload persistence, real SVG import and full backup restore on .193. Original drawing restored exactly; four original icons unchanged.

## 0.1.19

- Optional dot grid with independent snapping and 4/8/16/32/64 SVG-unit spacing.
- Snap drawing, shape movement, rectangle/ellipse resize handles and line endpoint handles.
- Separate 1x/2x display size and existing zoom; SVG geometry and exported dimensions are unchanged. Grid and handles are not exported.
- Persist view preferences separately from existing drawings and collections.
- Verified drawing, moving, resizing, reload persistence and display size on .193; test shapes were undone.
