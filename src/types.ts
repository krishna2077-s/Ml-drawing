export interface Point {
  x: number;
  y: number;
}

export interface CursorData {
  id: number;
  pos: Point;
  isClicking: boolean;
  handLabel: string;
}

declare global {
  interface Window {
    Hands: any;
    Camera: any;
    drawConnectors: any;
    drawLandmarks: any;
    HAND_CONNECTIONS: any;
  }
}
