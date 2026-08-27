/**
 * Interactive Canvas Signature Pad Engine
 */

import { Point, Stroke, SignaturePadOptions, BoundingBox } from '../types';
import { calculateStrokeWidth, createBezierFromPoints, distanceBetween } from './bezier';
import { strokesToSvg, strokesToJson, jsonToStrokes, calculateBoundingBox } from '../exporter/export';

export class SignaturePad {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private options: Required<SignaturePadOptions>;
  private strokes: Stroke[] = [];
  private currentStroke: Stroke = [];
  private undoStack: Stroke[][] = [];
  private isDrawing = false;
  private lastVelocity = 0;
  private lastWidth = 0;

  constructor(options: SignaturePadOptions) {
    this.canvas = options.canvas;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get 2D rendering context');
    }
    this.ctx = ctx;

    this.options = {
      canvas: options.canvas,
      penColor: options.penColor || '#000000',
      backgroundColor: options.backgroundColor || 'transparent',
      minWidth: options.minWidth || 1.5,
      maxWidth: options.maxWidth || 3.5,
      velocityFilterWeight: options.velocityFilterWeight || 0.7,
      throttle: options.throttle || 16,
      onBegin: options.onBegin || (() => {}),
      onEnd: options.onEnd || (() => {}),
    };

    this.lastWidth = (this.options.minWidth + this.options.maxWidth) / 2;
    this.bindEvents();
    this.handleResize();
  }

  public handleResize(): void {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const rect = this.canvas.getBoundingClientRect();
    const width = rect.width || this.canvas.width;
    const height = rect.height || this.canvas.height;

    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.ctx.resetTransform();
    this.ctx.scale(dpr, dpr);
    this.redraw();
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  private unbindEvents(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private createPoint(e: PointerEvent): Point {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      time: Date.now(),
      pressure: e.pressure || 0.5,
    };
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.canvas.setPointerCapture(e.pointerId);
    this.isDrawing = true;

    // Save undo snapshot
    this.undoStack.push(this.strokes.map((s) => [...s]));

    this.currentStroke = [];
    const pt = this.createPoint(e);
    this.currentStroke.push(pt);

    this.lastVelocity = 0;
    this.lastWidth = (this.options.minWidth + this.options.maxWidth) / 2;

    this.drawDot(pt);
    this.options.onBegin();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDrawing) return;

    const pt = this.createPoint(e);
    const lastPoint = this.currentStroke[this.currentStroke.length - 1];

    if (lastPoint && distanceBetween(lastPoint, pt) < 2) {
      return; // Ignore micro jitter
    }

    this.currentStroke.push(pt);

    if (this.currentStroke.length >= 4) {
      const len = this.currentStroke.length;
      const p1 = this.currentStroke[len - 4];
      const p2 = this.currentStroke[len - 3];
      const p3 = this.currentStroke[len - 2];
      const p4 = this.currentStroke[len - 1];

      const velocity = distanceBetween(p2, p3) / Math.max(1, p3.time - p2.time);
      const newWidth = calculateStrokeWidth(
        velocity,
        this.lastVelocity,
        this.options.minWidth,
        this.options.maxWidth,
        this.options.velocityFilterWeight
      );

      const curve = createBezierFromPoints(p1, p2, p3, p4, this.lastWidth, newWidth);
      this.drawCurve(curve);

      this.lastVelocity = velocity;
      this.lastWidth = newWidth;
    }
  };

  private handlePointerUp = (_e: PointerEvent): void => {
    if (!this.isDrawing) return;
    this.isDrawing = false;

    if (this.currentStroke.length > 0) {
      this.strokes.push([...this.currentStroke]);
    }
    this.currentStroke = [];
    this.options.onEnd();
  };

  private drawDot(point: Point): void {
    this.ctx.fillStyle = this.options.penColor;
    this.ctx.beginPath();
    this.ctx.arc(point.x, point.y, this.lastWidth / 2, 0, Math.PI * 2, true);
    this.ctx.fill();
  }

  private drawCurve(curve: { startPoint: Point; control1: Point; control2: Point; endPoint: Point; startWidth: number; endWidth: number }): void {
    this.ctx.strokeStyle = this.options.penColor;
    this.ctx.lineWidth = (curve.startWidth + curve.endWidth) / 2;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this.ctx.beginPath();
    this.ctx.moveTo(curve.startPoint.x, curve.startPoint.y);
    this.ctx.bezierCurveTo(
      curve.control1.x,
      curve.control1.y,
      curve.control2.x,
      curve.control2.y,
      curve.endPoint.x,
      curve.endPoint.y
    );
    this.ctx.stroke();
  }

  public redraw(): void {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const width = this.canvas.width / dpr;
    const height = this.canvas.height / dpr;

    this.ctx.clearRect(0, 0, width, height);

    if (this.options.backgroundColor !== 'transparent') {
      this.ctx.fillStyle = this.options.backgroundColor;
      this.ctx.fillRect(0, 0, width, height);
    }

    for (const stroke of this.strokes) {
      if (stroke.length === 0) continue;
      if (stroke.length === 1) {
        this.drawDot(stroke[0]);
        continue;
      }

      this.ctx.strokeStyle = this.options.penColor;
      this.ctx.lineWidth = (this.options.minWidth + this.options.maxWidth) / 2;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';

      this.ctx.beginPath();
      this.ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) {
        const p1 = stroke[i - 1];
        const p2 = stroke[i];
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        this.ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
      }
      const last = stroke[stroke.length - 1];
      this.ctx.lineTo(last.x, last.y);
      this.ctx.stroke();
    }
  }

  public isEmpty(): boolean {
    return this.strokes.length === 0 || this.strokes.every((s) => s.length === 0);
  }

  public clear(): void {
    this.undoStack.push(this.strokes.map((s) => [...s]));
    this.strokes = [];
    this.redraw();
  }

  public undo(): void {
    if (this.undoStack.length === 0) return;
    this.strokes = this.undoStack.pop() || [];
    this.redraw();
  }

  public getStrokes(): Stroke[] {
    return this.strokes.map((s) => [...s]);
  }

  public setStrokes(strokes: Stroke[]): void {
    this.strokes = strokes.map((s) => [...s]);
    this.redraw();
  }

  public toSVG(): string {
    return strokesToSvg(this.strokes, {
      penColor: this.options.penColor,
      backgroundColor: this.options.backgroundColor,
      minWidth: this.options.minWidth,
      maxWidth: this.options.maxWidth,
    });
  }

  public toJSON(): string {
    return strokesToJson(this.strokes);
  }

  public fromJSON(json: string): void {
    this.setStrokes(jsonToStrokes(json));
  }

  public getBoundingBox(): BoundingBox {
    return calculateBoundingBox(this.strokes);
  }

  public destroy(): void {
    this.unbindEvents();
  }
}
