/**
 * Bezier Curve & Velocity-Weighted Dynamics
 */

import { Point } from '../types';

export interface BezierCurve {
  startPoint: Point;
  control1: Point;
  control2: Point;
  endPoint: Point;
  startWidth: number;
  endWidth: number;
}

export function distanceBetween(p1: Point, p2: Point): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function velocityBetween(p1: Point, p2: Point): number {
  const timeDiff = p2.time - p1.time;
  if (timeDiff <= 0) return 0;
  return distanceBetween(p1, p2) / timeDiff;
}

export function calculateStrokeWidth(
  velocity: number,
  lastVelocity: number,
  minWidth: number,
  maxWidth: number,
  velocityFilterWeight = 0.7
): number {
  // Smooth velocity with Exponential Moving Average (EMA)
  const smoothedVelocity =
    velocityFilterWeight * velocity + (1 - velocityFilterWeight) * lastVelocity;

  // Faster movement = thinner line
  const clampedVelocity = Math.max(0, Math.min(10, smoothedVelocity));
  const normalized = 1 - clampedVelocity / 10;
  return Math.max(minWidth, minWidth + normalized * (maxWidth - minWidth));
}

export function createBezierFromPoints(
  p1: Point,
  p2: Point,
  p3: Point,
  p4: Point,
  startWidth: number,
  endWidth: number
): BezierCurve {
  // Compute cubic control points
  const dx1 = p2.x - p1.x;
  const dy1 = p2.y - p1.y;
  const dx2 = p3.x - p2.x;
  const dy2 = p3.y - p2.y;
  const dx3 = p4.x - p3.x;
  const dy3 = p4.y - p3.y;

  const control1: Point = {
    x: p2.x + (dx1 + dx2) / 6,
    y: p2.y + (dy1 + dy2) / 6,
    time: (p2.time + p3.time) / 2,
  };

  const control2: Point = {
    x: p3.x - (dx2 + dx3) / 6,
    y: p3.y - (dy2 + dy3) / 6,
    time: (p2.time + p3.time) / 2,
  };

  return {
    startPoint: p2,
    control1,
    control2,
    endPoint: p3,
    startWidth,
    endWidth,
  };
}
