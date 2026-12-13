# ProCV Studio

A browser-only CV builder. Profile data, job tracking, and preferences are stored in the browser's local storage; the app makes no API calls.

## Run locally

Serve this folder over HTTP so the browser can load the JavaScript modules:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000` in a browser.

## Included

- Live resume preview with six layouts, A4/US Letter sizing, RTL/LTR document language, a local QR generator, print/PDF, and HTML downloads.
- Local profiles, autosave, undo/redo, section reordering, smart paste, sample profiles, and contact privacy preview.
- Job-description keyword comparison, resume audit hints, and a local application tracker.
- Cover-letter and references documents, plus HTML and VCF contact-card downloads.

QR images are generated locally as SVG for web links up to 230 UTF-8 bytes.
Job matching and audit feedback are local heuristics and cannot guarantee ATS ranking or a hiring outcome.
