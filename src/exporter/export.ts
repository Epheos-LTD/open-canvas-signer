/**
 * Signature Vector SVG and JSON Exporter
 */

import { Stroke, SignatureExportOptions, BoundingBox } from '../types';

export function calculateBoundingBox(strokes: Stroke[], padding = 10): BoundingBox {
  if (strokes.length === 0 || strokes.every((s) => s.length === 0)) {
    return { minX: 0, minY: 0, maxX: 100, maxY: 100, width: 100, height: 100 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const stroke of strokes) {
    for (const pt of stroke) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  minX = Math.max(0, minX - padding);
  minY = Math.max(0, minY - padding);
  maxX = maxX + padding;
  maxY = maxY + padding;

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

/**
 * Export signature strokes as a standalone, scalable vector SVG XML string
 */
export function strokesToSvg(
  strokes: Stroke[],
  options: SignatureExportOptions = {}
): string {
  const {
    penColor = '#000000',
    backgroundColor = 'transparent',
    minWidth = 1.5,
    maxWidth = 3.5,
    trim = true,
  } = options;

  const bbox = trim
    ? calculateBoundingBox(strokes)
    : { minX: 0, minY: 0, maxX: 600, maxY: 300, width: 600, height: 300 };

  const strokeWidth = (minWidth + maxWidth) / 2;

  let svgPaths = '';
  for (const stroke of strokes) {
    if (stroke.length === 0) continue;
    if (stroke.length === 1) {
      // Single dot
      const pt = stroke[0];
      svgPaths += `<circle cx="${pt.x - bbox.minX}" cy="${pt.y - bbox.minY}" r="${strokeWidth / 2}" fill="${penColor}" />\n`;
      continue;
    }

    let d = `M ${stroke[0].x - bbox.minX} ${stroke[0].y - bbox.minY} `;
    for (let i = 1; i < stroke.length; i++) {
      const p1 = stroke[i - 1];
      const p2 = stroke[i];
      const midX = (p1.x + p2.x) / 2 - bbox.minX;
      const midY = (p1.y + p2.y) / 2 - bbox.minY;
      d += `Q ${p1.x - bbox.minX} ${p1.y - bbox.minY}, ${midX} ${midY} `;
    }
    const last = stroke[stroke.length - 1];
    d += `L ${last.x - bbox.minX} ${last.y - bbox.minY}`;

    svgPaths += `<path d="${d}" stroke="${penColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" fill="none" />\n`;
  }

  const bgRect =
    backgroundColor !== 'transparent'
      ? `<rect width="100%" height="100%" fill="${backgroundColor}" />\n`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${bbox.width} ${bbox.height}" width="${bbox.width}" height="${bbox.height}">
  ${bgRect}
  ${svgPaths}
</svg>`;
}

/**
 * Export raw stroke coordinates to JSON string
 */
export function strokesToJson(strokes: Stroke[]): string {
  return JSON.stringify(strokes);
}

/**
 * Import raw stroke coordinates from JSON string
 */
export function jsonToStrokes(json: string): Stroke[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed as Stroke[];
  } catch {
    return [];
  }
}
