import { describe, it, expect } from 'vitest';
import {
  distanceBetween,
  velocityBetween,
  calculateStrokeWidth,
  calculateBoundingBox,
  strokesToSvg,
  strokesToJson,
  jsonToStrokes,
  sha256,
  generateVerificationPayload,
  verifySignatureToken,
  Stroke,
} from '../src/index';

describe('Bezier & Dynamics Math', () => {
  it('calculates Euclidean distance and velocity correctly', () => {
    const p1 = { x: 0, y: 0, time: 1000 };
    const p2 = { x: 30, y: 40, time: 1050 };

    expect(distanceBetween(p1, p2)).toBe(50);
    expect(velocityBetween(p1, p2)).toBe(1); // 50px / 50ms = 1px/ms
  });

  it('thins stroke width as velocity increases', () => {
    const minWidth = 1.0;
    const maxWidth = 4.0;

    const slowWidth = calculateStrokeWidth(0.1, 0.1, minWidth, maxWidth);
    const fastWidth = calculateStrokeWidth(8.0, 8.0, minWidth, maxWidth);

    expect(slowWidth).toBeGreaterThan(fastWidth);
    expect(fastWidth).toBeGreaterThanOrEqual(minWidth);
    expect(slowWidth).toBeLessThanOrEqual(maxWidth);
  });
});

describe('Vector SVG & JSON Export', () => {
  const sampleStrokes: Stroke[] = [
    [
      { x: 10, y: 20, time: 100 },
      { x: 25, y: 35, time: 120 },
      { x: 50, y: 80, time: 150 },
    ],
    [
      { x: 100, y: 120, time: 200 },
      { x: 150, y: 180, time: 250 },
    ],
  ];

  it('computes tight bounding box for strokes', () => {
    const bbox = calculateBoundingBox(sampleStrokes, 5);
    expect(bbox.minX).toBe(5); // 10 - 5
    expect(bbox.minY).toBe(15); // 20 - 5
    expect(bbox.maxX).toBe(155); // 150 + 5
    expect(bbox.maxY).toBe(185); // 180 + 5
    expect(bbox.width).toBe(150);
  });

  it('generates valid vector SVG output', () => {
    const svg = strokesToSvg(sampleStrokes, { penColor: '#2563eb' });
    expect(svg).toContain('<svg');
    expect(svg).toContain('viewBox=');
    expect(svg).toContain('stroke="#2563eb"');
    expect(svg).toContain('</svg>');
  });

  it('serializes and deserializes strokes to/from JSON cleanly', () => {
    const json = strokesToJson(sampleStrokes);
    const deserialized = jsonToStrokes(json);
    expect(deserialized.length).toBe(2);
    expect(deserialized[0][0].x).toBe(10);
    expect(deserialized[1][1].y).toBe(180);
  });
});

describe('Cryptographic Verification & Stamping', () => {
  it('computes standard SHA-256 hashes correctly', () => {
    expect(sha256('hello world')).toBe('b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9');
  });

  it('generates and verifies tamper-evident signing tokens', () => {
    const strokes: Stroke[] = [[{ x: 10, y: 10, time: 1000 }, { x: 50, y: 50, time: 1050 }]];
    const documentContent = 'Legal Agreement Terms #12345';
    const timestamp = 1700000000000;

    const payload = generateVerificationPayload(
      'Alice Smith',
      'alice@example.com',
      documentContent,
      strokes,
      timestamp
    );

    expect(payload.signerName).toBe('Alice Smith');
    expect(payload.email).toBe('alice@example.com');
    expect(payload.token.length).toBe(64);

    // Verify valid signature
    const isValid = verifySignatureToken(payload, documentContent, strokes);
    expect(isValid).toBe(true);

    // Tampered document content fails verification
    const isTamperedDocValid = verifySignatureToken(payload, 'Tampered Agreement Terms #12345', strokes);
    expect(isTamperedDocValid).toBe(false);

    // Tampered stroke coordinates fail verification
    const tamperedStrokes: Stroke[] = [[{ x: 99, y: 99, time: 1000 }]];
    const isTamperedStrokeValid = verifySignatureToken(payload, documentContent, tamperedStrokes);
    expect(isTamperedStrokeValid).toBe(false);
  });
});
