export type ToolType = 'move' | 'brush-mask' | 'eraser-mask' | 'clone-stamp' | 'wand';

export interface Point {
  x: number;
  y: number;
}

export interface Dimensions {
  width: number;
  height: number;
}

export interface ToolSettings {
  size: number;
  hardness: number; // 0 to 1
  opacity: number; // 0 to 1
}

export interface HistoryState {
  imageData: ImageData; // The pixel data of the "edits" layer
  timestamp: number;
}

// Configuration for the clone stamp
export interface CloneSource {
  active: boolean;
  pX: number; // Percentage X relative to canvas
  pY: number; // Percentage Y relative to canvas
}
