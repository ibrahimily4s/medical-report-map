# Medical report map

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

## X-ray

The X-ray page shows a person's own picture with zoom, brightness and contrast, explains the parts of a healthy X-ray on a calculated see-through model, and puts the written report into plain words. It does not analyse the picture. Ribs, spine, shoulders and hand are simplified shapes. Pictures stay on the device.
