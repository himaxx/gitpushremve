import { ToolSettings } from './types';

export const MAX_HISTORY_STEPS = 20;
export const DEFAULT_CANVAS_SIZE = 800; // Placeholder until image loads

export const DEFAULT_SETTINGS: Record<string, ToolSettings> = {
  'brush-mask': { size: 40, hardness: 0.8, opacity: 1.0 },
  'eraser-mask': { size: 40, hardness: 0.9, opacity: 1.0 },
  'clone-stamp': { size: 60, hardness: 0.5, opacity: 0.9 },
  'wand': { size: 0, hardness: 0, opacity: 1 },
  'move': { size: 0, hardness: 0, opacity: 0 },
};

export const MASK_COLOR = 'rgba(239, 68, 68, 1.0)'; // Red Opaque (Visual transparency handled by CSS)
export const CLONE_SOURCE_COLOR = 'rgba(99, 102, 241, 0.8)'; // Indigo