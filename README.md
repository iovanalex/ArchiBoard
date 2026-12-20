# ArchiBoard 1.2.3 — public release candidate

Local editor for printable architecture mood boards.

## Install on desktop Chrome
1. Download the repository or clone it to a persistent local folder.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**, then **Load unpacked** and select the repository directory that contains `manifest.json`.
4. Pin ArchiBoard to the toolbar if desired. No Chrome Web Store account is required for this local test.

## Use
1. Click the extension icon to open the local editor.
2. Import your own photographs, drawings or other images you have permission to reproduce. Enter project title, credits and optional source URL manually. No website is read or fetched.
3. Wait until your local files finish loading. Select / deselect thumbnails; the initial selection samples up to six photos across the gallery. Select up to fifteen. Drag selected photos to reorder, use the arrows, or choose the star to make a dominant photo.
4. Choose a composition from the nine clickable layout previews or the Layout menu: Auto best fit, Adaptive rows, Adaptive columns, Regular grid, Hero left, Hero right, Hero top, Two feature images, or Asymmetric mosaic. Auto compares rows, columns, grid and mosaic against image aspect ratios to reduce crop. Choose Fill frames / Keep whole image. You may override the fit per photo. Edit the project title, location, year, architect, area, description, photo credits and URL. The URL produces a locally generated vector QR code. Check credits and abbreviated description against the source before printing.
5. Click **Print / Save PDF**. Chrome Save as PDF receives the current project title as a camelCase document title (e.g. lowBudgetBrickHouse.pdf); the architecture firm after a spaced slash and punctuation are omitted, and diacritics are normalized. The print dialog or OS may still apply its own filename rules. In the Chrome print dialog select **Save as PDF**, use 100% scale for an exact-size PDF (or Fit to printable area for a physical print), disable headers and footers, and retain the selected CSS page size. Verify the PDF page dimensions in your viewer before printing. For a physical printer select its matching paper setting and choose fit to printable area if the printer cannot print to the edge. The extension sets CSS @page to the selected physical paper dimensions; printer drivers can override that setting.
6. The board is temporary; export the PDF before closing the editor.

## Gallery previews
The left gallery uses two columns of larger, uncropped thumbnails. Hover a thumbnail for a large whole-image preview with its native resolution; keyboard focus also works. Click normally to select or deselect. Previews never appear in print.

## Direct canvas editing
- Click a photograph to expose eight resize handles. Drag an edge or corner; aligned neighbouring frames resize along the shared divider where possible. Frames remain on the photo area and cannot overlap each other. The QR still intentionally overlays its reserved corner as before.
- Drag the body of a photo onto another photo to exchange their positions while retaining the frame geometry. The highlighted target shows where it will be swapped.
- The sidebar order is synchronized. A manual arrangement remains in place when editing text or fitting/QR settings. Changing page margins or footer height scales the manual geometry proportionally. Adding/removing photos, Auto select, or choosing a preset starts a new automatic arrangement.
- Select an image directly on the canvas and click Remove image or press Delete / Backspace. The gallery copy and crop are retained; the remaining images are rearranged with the current layout preset. Undo restores the previous arrangement, including manual frame sizes.
- Undo (up to 30 canvas edits) or Reset layout (returns to the selected automatic preset). Handles, highlights and editing hints do not print.
- Canvas geometry was validated with 17,280 resize scenarios, testing no photo overlap, bounds, swaps, shared dividers and minimum sizes; run node tests/canvas.cjs. Interactive Chrome pointer/print testing remains pending.

## Per-image Crop / Zoom
Select a photo and click Crop / Zoom, or double-click it. Use the slider (100–800%), +/- or scroll wheel over that photo, and drag the image within its unchanged frame. Done applies, Cancel restores the previous crop, Reset crop centers the image at its original fit. Crop is non-destructive, attached to the original photo and retained through swaps, page changes and resizing. Undo includes committed crop edits. Effective print DPI accounts for crop zoom. The preview and print use the same clipping geometry.

## Paper formats
Select A4 (210 × 297 mm), A3 (297 × 420 mm), SRA3 (320 × 450 mm), 500 × 700 mm, or Custom (each side 150–1500 mm). All formats support portrait and landscape. The chosen physical dimensions update the preview, photo geometry, and CSS @page for PDF printing. Manual layouts scale proportionally when size or orientation changes. Printer drivers and Chrome settings may override the requested paper size; verify actual PDF dimensions. Use 100% scale for exact dimensions or Fit for physical printers.
  
## Page margins and QR
The page margin is 2 mm by default. Choose 0 mm for edge-to-edge output, or 5 or 10 mm for more whitespace. QR size is independent of footer height (28, 34 or 40 mm; default 34 mm). The QR is anchored 1 mm from the right and bottom paper edges, with its own four-module quiet zone. In compact/minimal footer modes it can extend upward onto a small corner of the photo region; the white QR tile intentionally overlays that corner while the text reserves its own space. Use print-fit scaling if your printer cannot print edge to edge.

## Footer sizes
- Compact (default): 27 mm footer, 286 mm photograph area at the default 2 mm margin; title, project data, photo credit, description and QR.
- Minimal: 22 mm footer, 291 mm photograph area at the default 2 mm margin; title, project data, credit and QR without description.
- Extended: 44 mm footer, 269 mm photograph area at the default 2 mm margin, suitable for longer text.
- Compact and extended automatically fit text within the allocated space and shorten overly long descriptions on the sheet with an ellipsis, keeping the complete editor text. Very long project metadata triggers a warning and prevents printing until corrected. Check QR scanning on the final print; a larger QR size is recommended if its modules are too small.

## Limits
- Local file import only: no website extraction, image download, account, analytics, cloud or remote executable code.
- Initial images are evenly sampled; descriptions are written or pasted by the user. 300 effective DPI is a target, not upsampling. Low effective resolution is flagged.
- Photo fit supports non-destructive crop zoom and pan; PDF export uses Chrome's print engine.
- Geometry, filename, and permission audits are tested. Interactive Chrome installation, PDF export and Store review are pending.

Third-party QR library: Kazuhiko Arase, MIT license, included locally under vendor/. No remote executable code.
