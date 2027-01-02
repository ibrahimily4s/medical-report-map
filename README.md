# Claro

Live site: https://ibrahimily4s.github.io/medical-report-map/

A free website that turns lab reports into pictures. Everything runs in the visitor's browser: no server, no accounts, nothing uploaded.

## Put it online with GitHub Pages

1. Create a new public repository on GitHub.
2. Upload everything in this folder, keeping the `art` and `organs` folders.
3. Open Settings, then Pages. Under Branch, choose `main` and `/ (root)`, then Save.
4. After a minute or two the site is at `https://YOUR-NAME.github.io/REPOSITORY-NAME/`.

## Privacy

Photos, PDFs and text are read in the visitor's browser. The page's content security policy only allows connections back to its own files, so a report cannot be sent anywhere. Nothing is stored unless the visitor turns on "Keep my reports in this browser".

## Not in this version

Ask Claude and translated explanations need Claude, so they are not here.

## Before promoting it

No clinician has reviewed the medical content. Keep the notice at the top of the page until one has.

## Credits

3D organs: Browne K, et al. HuBMAP CCF 3D Reference Object Library, CC BY 4.0, simplified for the web.
https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html

Three.js (MIT), PDF.js (Apache 2.0), ONNX Runtime Web (MIT), PaddleOCR PP-OCRv6 and PP-OCRv4 text models (Apache 2.0), Tesseract.js and its English data as a fallback for older phones (Apache 2.0), Hanken Grotesk (SIL OFL 1.1). Copies are in `vendor`.

## Explore the body

`anatomy/` is the 3D atlas. `shell.js` opens it over the page in a frame from this same site, so an open report is not lost. It loads nothing from other sites and never sees the report. When anything in `anatomy/` changes, change the `b...` stamp in `anatomy/index.html`, `app.js`, `viewer.js` and `micro.js`. Quiz choices, missed questions and saved views are kept in the visitor's browser.

Model: BodyParts3D, (c) The Database Center for Life Science, CC BY-SA 2.1 Japan, mixed and modified by Z-Anatomy (https://www.z-anatomy.com), then simplified and recolored here. The model files in `anatomy/models` and `anatomy/atlas.json` are shared under the same license: keep this credit and share changes alike. Reference text in `anatomy/info` is adapted from Wikipedia (CC BY-SA). Bronchioles, air sacs, heart wiring and the microscopic views are illustrations made for Claro. No clinician has reviewed this content yet.

## X-ray

The X-ray page shows a person's own picture with zoom, brightness and contrast, explains the parts of a healthy X-ray on a calculated see-through model, and puts the written report into plain words. It does not analyse the picture. Ribs, spine, shoulders and hand are simplified shapes. Pictures stay on the device.

## Information only
Claro repeats the report, says what each test measures and teaches anatomy. Do not add causes, conditions, treatment or lifestyle advice, medicine checks, suggested tests, risk scores or ranges the report did not print.

Report pictures (`art/<organ>.webp`, `art/o-*.webp`, `art/m-*.webp`, `art/base.webp`) are renders of the Z-Anatomy model in `anatomy/` (CC BY-SA). Tapping an organ in a report opens the live model through `Explore.see()` in `shell.js`.
