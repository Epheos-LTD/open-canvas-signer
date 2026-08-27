# ✍️ @epheos/canvas-signer

[![npm version](https://img.shields.io/npm/v/@epheos/canvas-signer.svg)](https://www.npmjs.com/package/@epheos/canvas-signer)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)

Zero-dependency HTML5 Canvas Vector Signature Capture, SVG/PNG Exporter, and Cryptographic Document Stamping Engine in TypeScript. Extracted from the production codebase of [epheos.com](https://epheos.com).

---

## ✨ Features

- 🖋️ **Natural Fountain Pen Dynamics**: Velocity-weighted cubic Bezier curve stroke interpolation. Fast strokes taper naturally while slow strokes expand smoothly.
- 📐 **Vector SVG & JSON Export**: Export pixel-perfect scalable SVG vector XML or compact JSON stroke arrays with tight bounding-box trimming.
- 🔒 **Cryptographic Document Stamping**: Built-in zero-dependency SHA-256 hashing to generate tamper-evident signing packages and verification tokens.
- ⚡ **Zero External Dependencies**: Works across browser frontends, React/Vue/Svelte components, Node.js server environments, and Web Workers.
- 🔄 **Undo / Redo & State Restore**: Full undo/redo snapshot stack and programmatic stroke loading from JSON.

---

## 📦 Installation

```bash
npm install @epheos/canvas-signer
# or
pnpm add @epheos/canvas-signer
# or
yarn add @epheos/canvas-signer
```

---

## 🚀 Quick Start

### 1. Interactive Signature Pad

```typescript
import { SignaturePad } from '@epheos/canvas-signer';

const canvas = document.getElementById('signature-canvas') as HTMLCanvasElement;

const pad = new SignaturePad({
  canvas,
  penColor: '#1e3a8a',
  minWidth: 1.5,
  maxWidth: 4.0,
  onEnd: () => {
    console.log('User completed a stroke');
  },
});

// Export to vector SVG
const svgXml = pad.toSVG();

// Export to JSON
const strokeJson = pad.toJSON();

// Undo last stroke or clear
pad.undo();
pad.clear();
```

### 2. Exporting Vector SVG from Raw Strokes

```typescript
import { strokesToSvg, Stroke } from '@epheos/canvas-signer';

const strokes: Stroke[] = [
  [
    { x: 10, y: 20, time: 100 },
    { x: 25, y: 35, time: 120 },
    { x: 50, y: 80, time: 150 },
  ],
];

const svg = strokesToSvg(strokes, {
  penColor: '#000000',
  trim: true, // Trims padding to exact bounding box
});
```

### 3. Cryptographic Document Stamping & Verification

```typescript
import {
  generateVerificationPayload,
  verifySignatureToken,
} from '@epheos/canvas-signer';

const documentText = 'Master Services Agreement #45829';
const strokes = pad.getStrokes();

// Generate tamper-evident signing verification token
const payload = generateVerificationPayload(
  'Alice Smith',
  'alice@example.com',
  documentText,
  strokes
);

console.log('Verification Token:', payload.token);

// Later: verify signature integrity
const isValid = verifySignatureToken(payload, documentText, strokes);
console.log('Signature is authentic:', isValid);
```

---

## 🧪 Testing

```bash
npm test
```

---

## 📄 License

MIT © [Epheos](https://epheos.com)
