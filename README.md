# ATLAS Icon Studio Plugin Repository

An external ATLAS plugin repository for editing and organizing monochrome SVG icons, previewing common image files, and creating Home Assistant custom icon-set resources. The included vector icon set registers the `atlas:` namespace, with `atlas:home` as its example.

## Install in ATLAS

Add this repository catalog URL in ATLAS Administration's Plugin Manager:

```text
https://raw.githubusercontent.com/rockbaer2007/atlas-icon-studio-plugin/main/repository.json
```

The Home Assistant Card Editor remains ATLAS's only integrated reference plugin. Icon Studio is a separately maintained external plugin.

## Local development

```sh
npm run build
npm run check
```

The builder synchronizes `repository.json` and the generated install package from the plugin manifest. Run it after each version change. `npm test` verifies icon validation and generated icon-set behavior.

## Home Assistant `atlas:` icon set

The plugin also includes a separate colored graphics editor with rectangle, ellipse, line, freehand and text tools; selection, move, duplicate and layer ordering; transparent fill/background; stroke, text-size and zoom controls; and up to ten undo/redo steps. Save as exports SVG, PNG or WebP, with optional transparency for raster backgrounds. Drafts stay in browser-local storage. This editor remains separate from the monochrome `atlas:` icon set.

The plugin stores its icon collection in browser-local IndexedDB and automatically migrates older local-storage data. Its virtualized list renders 24 icons at a time, while search and export cover the complete collection; there is no fixed icon-count limit. Selected icons can be deleted successively; the reference icon `atlas:home` is protected, and the next deletable icon is selected after each removal. Import JSON collections or Icon Studio generated `atlas-iconset.js` files from the PC, and resolve duplicate names by replacing, skipping or automatic renaming. The PC export remains available. With `/config/www` approved in File Studio, Icon Studio can also read and write the Home Assistant icon-set file. Replacing it creates a backup; alternatively, create a numbered file and add the displayed `/local/...` resource path in Home Assistant.

SVG imports accept common primitives, paths, curves and numeric transforms, retaining colors and strokes. Unsupported SVG features produce an explicit error; scripts and external references are rejected. PNG, JPG and WebP are previewed and downloaded as ordinary images into separate suggested folders; simple raster artwork can optionally be traced to a separate colored SVG. Home Assistant's custom icon-set API requires SVG vector paths and does not return raster files as `atlas:` icons. See [`plugins/icon-studio/README.md`](plugins/icon-studio/README.md) for setup and format limits.

File Studio can open SVG, PNG, JPG/JPEG and WebP files directly in Icon Studio from its image preview. Raster files open as previews; simple SVG path files are imported into the monochrome icon set. Both plugins must be installed on the same ATLAS server and the file must remain accessible. The handoff uses a short-lived browser-local key and the existing approved File Studio asset endpoint.

## Shared plugin layout

Terminal 0.1.11, File Studio 0.1.53, Icon Library 0.1.10 and Icon Studio 0.1.18 share a compact full-width shell: Auto/Light/Dark theme controls, Plugin Hub and DE/EN/FR on the right. Existing settings are preserved. File Studio can hide its tree and file list independently; an explicitly saved width limit remains respected.

Icon Library defaults to “All available HA icon sets” and searches bundled MDI, saved collections, supported static files in approved `/config/www/` paths and reachable HA adapters offering an icon list. Icon set, search and source fields sit side by side on larger screens. Sets without a list or inaccessible from this window cannot be discovered automatically. Clicking copies the complete icon code. Local HTTP pages use a copy fallback; if the browser blocks both methods, the selected code is offered for manual copying.

## Dot grid and snapping from 0.1.19

The dot grid and “Snap to grid” can be enabled independently. Grid spacing is 4, 8, 16, 32 or 64 SVG units. Drawing and moving respect snapping; rectangles and ellipses have four resize handles, and lines have two endpoint handles.

Canvas size offers 1× and 2×. At 100% zoom these display at 512×512 or 1024×1024 pixels; the additional zoom remains available. SVG coordinates and export stay at 512×512. Grid dots and handles are not exported. The canvas area scrolls when the screen is too small.

Grid visibility, snapping, spacing, canvas size and zoom are saved in the browser separately from drawings and icon collections. Existing data is preserved. Drawing, moving, resizing, 2× display and preference restoration after reload were verified on `.193`; the temporary test drawing was undone.

## Collection and drawing editor exchange from 0.1.20

**Open in drawing editor** loads the selected collection entry below. An existing drawing is retained in **Saved drafts** first. **Add to collection** asks for a unique name; **Apply changes** updates the loaded entry. **New icon** in the drawing area starts a new draft and preserves the previous one. Selection, thumbnail and preview update immediately.

The collection distinguishes monochrome `atlas:` path icons and colored **SVG graphics**. Graphics retain colors and strokes and are used as SVG files; the displayed `/local/atlas-icons/svg/NAME.svg` path requires placing the exported file there. Converting an existing path icon to a graphic requires explicit confirmation; the `home` reference remains protected. HA iconset export and JavaScript-file saving include monochrome icons only and ask before excluding graphics from a mixed collection.

SVG import supports paths and curves, simple groups, rectangles, circles, ellipses, lines, polylines, polygons and numeric transforms. External primitives become movable paths; this is not a general node editor. Colors and strokes are retained. Complex CSS, gradients, filters, rounded rectangles and arbitrarily transformed external text are rejected with a reason; convert external text to paths first if needed. Imported SVG code is never executed.

Own SVG exports include validated editable shape data. Re-import retains native rectangles, ellipses, lines, freehand paths and text with their properties. **Back up collection** creates schema-2 JSON containing icons, graphics, the current draft and saved drafts. Legacy schema-1 backups remain readable. Imported drafts are added to the list rather than replacing the canvas without asking. Undo/redo history remains session-local. Browser data still belongs to its profile, scheme, host and port; an HA backup alone does not include it.

Selection/preview, opening, adding, color changes, applying edits, reload, real SVG file import and full JSON restore were verified on `.193`. The four original icons were unchanged and the original drawing was restored exactly. Examples `ugso-exchange-test` and `ugso-svg-import-test` remain available. A full backup and local source/collection backups were created first.

## Nutzerrückmeldung zum Produktivbetrieb vom 29.11.2026

Der Nutzer meldet nach Installation des Updates einen bisher erfolgreichen Praxistest auf seinem Produktivsystem: Soweit erkennbar ist alles in Ordnung. Diese Rückmeldung ergänzt die dokumentierten Funktionsprüfungen auf `.193`.

## User report from production use, 29 November 2026

After installing the update, the user reports a successful practical test on their production system so far: everything appears to be working correctly. This report supplements the documented functional checks on `.193`.

## Retour utilisateur en production du 29 novembre 2026

Après installation de la mise à jour, l’utilisateur signale un essai pratique jusqu’ici réussi sur son système de production : tout semble fonctionner correctement. Ce retour complète les vérifications fonctionnelles documentées sur `.193`.
