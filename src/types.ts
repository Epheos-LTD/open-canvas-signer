/**
 * Types and Interfaces for @epheos/canvas-signer
 */

export interface Point {
  x: number;
  y: number;
  time: number;
  pressure?: number;
}

export type Stroke = Point[];

export interface SignaturePadOptions {
  canvas: HTMLCanvasElement;
  penColor?: string;
  backgroundColor?: string;
  minWidth?: number;
  maxWidth?: number;
  velocityFilterWeight?: number;
  throttle?: number;
  onBegin?: () => void;
  onEnd?: () => void;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface SignatureExportOptions {
  format?: 'svg' | 'png' | 'jpeg' | 'json';
  penColor?: string;
  backgroundColor?: string;
  minWidth?: number;
  maxWidth?: number;
  trim?: boolean; // Trim transparent padding around bounding box
  quality?: number; // 0 to 1 for jpeg/webp
}

export interface VerificationPayload {
  signerName: string;
  email: string;
  timestamp: number;
  documentHash: string;
  signatureHash: string;
  token: string;
}
