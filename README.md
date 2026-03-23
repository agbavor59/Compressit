# CompressIt — Browser File Compressor

A privacy-focused, browser-based file compression tool for images and PDFs. All compression happens locally on your device — no files are ever uploaded to a server.

## Features

- **Image compression** — supports PNG, JPG, and WebP formats
- **PDF compression** — lossless re-serialization or lossy rasterization depending on quality setting
- **Drag-and-drop** file upload or click-to-browse
- **Quality slider** — choose between max compression, balanced, or high quality
- **Download all** compressed files at once, or individually
- **Copy to clipboard** for compressed images
- Real-time compression progress and size savings display

## Tech Stack

- [React 18](https://react.dev/) + [Vite 5](https://vitejs.dev/)
- [pdf-lib](https://pdf-lib.js.org/) — PDF manipulation
- [pdfjs-dist](https://mozilla.github.io/pdf.js/) — PDF rendering
- Canvas API (with OffscreenCanvas support) for image compression
- Plain CSS — no UI framework

## Getting Started

**Prerequisites:** Node.js v14+

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with HMR |
| `npm run build` | Build for production (outputs to `dist/`) |
| `npm run preview` | Preview the production build locally |

## How It Works

### Image Compression
- **JPEG / WebP** — re-exported via Canvas API at the selected quality level
- **PNG** — compressed by scaling dimensions (lossless)

### PDF Compression
- **Quality ≥ 70** — lossless: re-serializes the PDF with object streams, preserving text and links (5–20% savings)
- **Quality < 70** — lossy: each page is rasterized to JPEG and re-embedded (significant savings, but text will not be selectable)

## Privacy

All processing is done entirely in your browser. No data leaves your device.

## Project Structure

```
src/
├── main.jsx
├── App.jsx
├── index.css
├── pages/
│   └── Compressor.jsx      # Main page
├── components/
│   ├── Header.jsx
│   ├── Dropzone.jsx
│   ├── FileCard.jsx
│   └── QualitySlider.jsx
└── utils/
    ├── imageCompressor.js
    └── pdfCompressor.js
```
