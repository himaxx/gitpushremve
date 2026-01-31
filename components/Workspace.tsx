import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToolType, ToolSettings, Point, Dimensions, CloneSource } from '../types';
import { getFeatheredBrush, fastInpaint } from '../utils/cv';
import { CLONE_SOURCE_COLOR, MASK_COLOR } from '../constants';

interface WorkspaceProps {
  imageSrc: string | null;
  activeTool: ToolType;
  toolSettings: ToolSettings;
  isProcessing: boolean;
  onProcessingStart: () => void;
  onProcessingEnd: () => void;
  triggerInpaint: number;
  triggerUndo: number;
  onUndoAvailable: (hasUndo: boolean) => void;
}

export const Workspace: React.FC<WorkspaceProps> = ({
  imageSrc,
  activeTool,
  toolSettings,
  isProcessing,
  onProcessingStart,
  onProcessingEnd,
  triggerInpaint,
  triggerUndo,
  onUndoAvailable
}) => {
  // Container refs
  const containerRef = useRef<HTMLDivElement>(null);

  // Canvas refs
  const canvasRef = useRef<HTMLCanvasElement>(null); // Displays final output
  const tempRef = useRef<HTMLCanvasElement>(null); // Displays current stroke
  const maskRef = useRef<HTMLCanvasElement>(null); // Stores the Inpaint Mask (red)
  const cursorRef = useRef<HTMLCanvasElement>(null); // Displays brush cursor

  // State
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [dimensions, setDimensions] = useState<Dimensions>({ width: 800, height: 600 });
  const [lastPoint, setLastPoint] = useState<Point | null>(null);
  const [cloneSource, setCloneSource] = useState<CloneSource>({ active: false, pX: 0, pY: 0 });
  const [cloneOffset, setCloneOffset] = useState<Point | null>(null);

  // Gesture State
  const pointers = useRef<Map<number, Point>>(new Map());
  const prevPinch = useRef<{ dist: number; center: Point } | null>(null);

  // History
  const historyRef = useRef<ImageData[]>([]);

  // 1. Initialize Canvas when Image Loads
  useEffect(() => {
    if (!imageSrc || !canvasRef.current || !maskRef.current || !tempRef.current) return;

    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      const w = img.width;
      const h = img.height;
      setDimensions({ width: w, height: h });

      // Calculate initial fit
      if (containerRef.current) {
        const cw = containerRef.current.clientWidth;
        const ch = containerRef.current.clientHeight;
        const s = Math.min((cw - 40) / w, (ch - 40) / h);
        setScale(s);
        setOffset({
          x: (cw - w * s) / 2,
          y: (ch - h * s) / 2
        });
      }

      // Setup main canvas
      const ctx = canvasRef.current!.getContext('2d');
      canvasRef.current!.width = w;
      canvasRef.current!.height = h;
      ctx!.drawImage(img, 0, 0);

      // Save initial history
      historyRef.current = [ctx!.getImageData(0, 0, w, h)];
      onUndoAvailable(false);

      // Setup mask canvas
      maskRef.current!.width = w;
      maskRef.current!.height = h;

      // Setup temp canvas
      tempRef.current!.width = w;
      tempRef.current!.height = h;
    };
  }, [imageSrc]);

  // 2. Handle Resize for Cursor Canvas
  useEffect(() => {
    if (!containerRef.current || !cursorRef.current) return;

    const updateSize = () => {
      if (containerRef.current && cursorRef.current) {
        cursorRef.current.width = containerRef.current.clientWidth;
        cursorRef.current.height = containerRef.current.clientHeight;
      }
    };

    window.addEventListener('resize', updateSize);
    updateSize();
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // 3. Process Inpainting when triggered
  useEffect(() => {
    if (triggerInpaint === 0 || !canvasRef.current || !maskRef.current) return;

    const performHeal = async () => {
      onProcessingStart();

      // Small delay to let UI render the "Processing" state
      await new Promise(r => setTimeout(r, 50));

      const ctx = canvasRef.current!.getContext('2d');
      const maskCtx = maskRef.current!.getContext('2d');

      if (ctx && maskCtx) {
        const maskData = maskCtx.getImageData(0, 0, dimensions.width, dimensions.height);

        // Run Algorithm
        fastInpaint(ctx, dimensions.width, dimensions.height, maskData.data);

        // Clear Mask
        maskCtx.clearRect(0, 0, dimensions.width, dimensions.height);

        // Save History
        const newData = ctx.getImageData(0, 0, dimensions.width, dimensions.height);
        historyRef.current.push(newData);
        if (historyRef.current.length > 20) historyRef.current.shift();
        onUndoAvailable(historyRef.current.length > 1);
      }

      onProcessingEnd();
    };

    performHeal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerInpaint]);

  // 4. Process Undo
  useEffect(() => {
    if (triggerUndo === 0 || !canvasRef.current) return;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    if (historyRef.current.length > 1) {
      historyRef.current.pop(); // Remove current state
      const previousState = historyRef.current[historyRef.current.length - 1]; // Get previous
      ctx.putImageData(previousState, 0, 0);

      // Also clear mask if any, to be safe, though usually undo implies reverting image changes
      // If we wanted to undo mask strokes, we'd need a separate mask history. 
      // For now, let's assuming undo is for "Image Changes" only, but user might expect mask undo.
      // Given complexity, let's just clear mask on undo to avoid sync issues.
      const maskCtx = maskRef.current?.getContext('2d');
      maskCtx?.clearRect(0, 0, dimensions.width, dimensions.height);

      onUndoAvailable(historyRef.current.length > 1);
    }
  }, [triggerUndo]);


  // Helper: Screen to Canvas Coordinates
  const getCanvasPoint = (clientX: number, clientY: number): Point => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;

    return {
      x: (screenX - offset.x) / scale,
      y: (screenY - offset.y) / scale
    };
  };

  // Helper: Draw Brush Stroke
  const drawStroke = (ctx: CanvasRenderingContext2D, p1: Point, p2: Point, isErase: boolean = false) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = toolSettings.size;

    if (activeTool === 'brush-mask') {
      ctx.strokeStyle = MASK_COLOR;
      ctx.globalCompositeOperation = 'source-over';
    } else if (activeTool === 'eraser-mask') {
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.globalCompositeOperation = 'destination-out';
    } else if (activeTool === 'clone-stamp') {
      return;
    }

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Reset GCO
    ctx.globalCompositeOperation = 'source-over';
  };

  // Pointer Handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Track pointer
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Multi-touch gesture start detection
    if (pointers.current.size === 2) {
      setIsDrawing(false); // Cancel drawing
      const pts = Array.from(pointers.current.values()) as Point[];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      prevPinch.current = { dist, center };
      return;
    }

    // Ignore if more than 2 fingers
    if (pointers.current.size > 2) return;

    // Single touch logic
    if (activeTool === 'move' || e.button === 1 || e.shiftKey) {
      setIsDragging(true);
      setLastPoint({ x: e.clientX, y: e.clientY }); // Screen coords for panning
      return;
    }

    const pt = getCanvasPoint(e.clientX, e.clientY);

    // Clone Stamp Logic: Alt+Click to set source
    if (activeTool === 'clone-stamp') {
      if (e.altKey) {
        setCloneSource({
          active: true,
          pX: pt.x / dimensions.width,
          pY: pt.y / dimensions.height
        });
        return;
      }

      if (!cloneSource.active) {
        alert("Hold Alt + Click (or Long Press on Mobile?) to select a clone source first.");
        return;
      }

      const sourceX = cloneSource.pX * dimensions.width;
      const sourceY = cloneSource.pY * dimensions.height;
      setCloneOffset({ x: sourceX - pt.x, y: sourceY - pt.y });
    }

    setIsDrawing(true);
    setLastPoint(pt); // Canvas coords

    // Initial dot
    const ctx = activeTool.includes('mask') ? maskRef.current?.getContext('2d') : canvasRef.current?.getContext('2d');
    if (ctx) {
      if (activeTool === 'clone-stamp') {
        handleCloneStamp(ctx, pt);
      } else {
        drawStroke(ctx, pt, pt, activeTool === 'eraser-mask');
      }
    }
  };

  const handleCloneStamp = (ctx: CanvasRenderingContext2D, pt: Point) => {
    if (!cloneSource.active || !cloneOffset || !canvasRef.current) return;

    const sX = pt.x + cloneOffset.x;
    const sY = pt.y + cloneOffset.y;

    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, toolSettings.size / 2, 0, Math.PI * 2);
    ctx.clip();

    // Use latest history as source to avoid smearing existing stroke
    const snapshot = historyRef.current[historyRef.current.length - 1];
    if (snapshot) {
      ctx.drawImage(canvasRef.current, sX - toolSettings.size / 2, sY - toolSettings.size / 2, toolSettings.size, toolSettings.size, pt.x - toolSettings.size / 2, pt.y - toolSettings.size / 2, toolSettings.size, toolSettings.size);
    }

    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();

    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 1. Handle Multi-touch Pinch/Pan
    if (pointers.current.size === 2 && prevPinch.current) {
      const pts = Array.from(pointers.current.values()) as Point[];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };

      // Calculate deltas
      // Zoom
      const zoomDelta = dist / prevPinch.current.dist;
      const newScale = Math.min(Math.max(0.1, scale * zoomDelta), 10);

      // Pan
      // Calculate where the center was relative to the canvas
      // We want the point under 'center' to remain under 'center' after scale/pan
      // But simplifying: simple differential pan
      const dx = center.x - prevPinch.current.center.x;
      const dy = center.y - prevPinch.current.center.y;

      // Apply
      // For zoom around center:
      // offset_new = center - (center - offset_old) * (new_scale / old_scale)
      // This is complex to mix with pan. 
      // Let's do simple differential pan first, then zoom centered on "center" ??
      // Actually, simple separate updates feel better on touch usually unless mathematically perfect.

      // Stable Zoom Logic:
      // The point P under the pinch center should stay stationary relative to screen.
      // Screen Point Cs = center
      // Canvas Point Pc = (Cs - Offset) / Scale
      // New Offset = Cs - Pc * NewScale

      const pinchCenterScreen = prevPinch.current.center; // Use previous center to minimize jitter? No current.
      // Actually, standard pinch logic:
      // 1. Translate such that the pinch center is at origin
      // 2. Scale
      // 3. Translate back, plus the pan delta.

      // Simplified:
      // Update Scale
      setScale(newScale);

      // Update Offset for Pan + Zoom compensation
      // Compensation:
      // The zoom happened around 'center'.
      // so offset += (center - offset) * (1 - zoomDelta)
      const scaleRatio = newScale / scale;
      const zoomOffsetX = (center.x - offset.x) * (1 - scaleRatio);
      const zoomOffsetY = (center.y - offset.y) * (1 - scaleRatio);

      setOffset(prev => ({
        x: prev.x + dx + zoomOffsetX,
        y: prev.y + dy + zoomOffsetY
      }));

      prevPinch.current = { dist, center };
      return;
    }

    // 2. Handle Single Finger Pan
    if (isDragging && lastPoint && pointers.current.size === 1) {
      const dx = e.clientX - lastPoint.x;
      const dy = e.clientY - lastPoint.y;
      setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      setLastPoint({ x: e.clientX, y: e.clientY });
      return;
    }

    const pt = getCanvasPoint(e.clientX, e.clientY);

    // 3. Handle Cursor
    const cursorCtx = cursorRef.current?.getContext('2d');
    if (containerRef.current && cursorCtx) {
      cursorCtx.clearRect(0, 0, cursorRef.current!.width, cursorRef.current!.height);

      if (!isDragging && pointers.current.size < 2) {
        const screenRect = containerRef.current.getBoundingClientRect();
        const cursorX = e.clientX - screenRect.left;
        const cursorY = e.clientY - screenRect.top;

        cursorCtx.strokeStyle = 'white';
        cursorCtx.lineWidth = 1;
        cursorCtx.shadowBlur = 2;
        cursorCtx.shadowColor = 'black';
        cursorCtx.beginPath();
        cursorCtx.arc(cursorX, cursorY, (toolSettings.size * scale) / 2, 0, Math.PI * 2);
        cursorCtx.stroke();

        // Clone source preview
        if (activeTool === 'clone-stamp' && cloneSource.active) {
          let sX, sY;
          if (isDrawing && cloneOffset) {
            sX = (pt.x + cloneOffset.x) * scale + offset.x;
            sY = (pt.y + cloneOffset.y) * scale + offset.y;
          } else {
            sX = (cloneSource.pX * dimensions.width * scale) + offset.x;
            sY = (cloneSource.pY * dimensions.height * scale) + offset.y;
          }
          cursorCtx.strokeStyle = CLONE_SOURCE_COLOR;
          cursorCtx.setLineDash([4, 4]);
          cursorCtx.beginPath();
          cursorCtx.arc(sX, sY, (toolSettings.size * scale) / 2, 0, Math.PI * 2);
          cursorCtx.stroke();
          cursorCtx.setLineDash([]);
        }
      }
    }

    // 4. Handle Drawing
    if (isDrawing && lastPoint && pointers.current.size === 1) {
      const ctx = activeTool.includes('mask') ? maskRef.current?.getContext('2d') : canvasRef.current?.getContext('2d');

      if (ctx) {
        if (activeTool === 'clone-stamp') {
          handleCloneStamp(ctx, pt);
        } else {
          drawStroke(ctx, lastPoint, pt, activeTool === 'eraser-mask');
        }
      }
      setLastPoint(pt);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    e.preventDefault();
    pointers.current.delete(e.pointerId);

    if (pointers.current.size < 2) {
      prevPinch.current = null;
    }

    if (pointers.current.size === 0) {
      setIsDragging(false);
      if (isDrawing) {
        setIsDrawing(false);
        // Save history
        if (activeTool === 'clone-stamp' && canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            historyRef.current.push(ctx.getImageData(0, 0, dimensions.width, dimensions.height));
            if (historyRef.current.length > 20) historyRef.current.shift();
            onUndoAvailable(historyRef.current.length > 1);
          }
        }
      }
    }
  };

  // Keep Wheel for Desktop Zoom
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const zoomSensitivity = 0.001;
      const newScale = Math.max(0.1, Math.min(10, scale - e.deltaY * zoomSensitivity));

      // Zoom toward mouse pointer
      const rect = containerRef.current!.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // P_canvas = (Mouse - Offset) / Scale
      // Mouse = P_canvas * NewScale + NewOffset
      // NewOffset = Mouse - P_canvas * NewScale
      const canvasX = (mouseX - offset.x) / scale;
      const canvasY = (mouseY - offset.y) / scale;

      const newOffsetX = mouseX - canvasX * newScale;
      const newOffsetY = mouseY - canvasY * newScale;

      setScale(newScale);
      setOffset({ x: newOffsetX, y: newOffsetY });
    } else {
      setOffset(prev => ({ x: prev.x - e.deltaX, y: prev.y - e.deltaY }));
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 relative overflow-hidden cursor-crosshair touch-none w-full h-full"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    >
      <div
        className="absolute top-0 left-0 origin-top-left transition-transform duration-0 ease-out checkerboard shadow-2xl rounded-sm ring-1 ring-white/10"
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          width: dimensions.width,
          height: dimensions.height
        }}
      >
        {/* Layer 1: Main Image */}
        <canvas ref={canvasRef} className="absolute top-0 left-0" />

        {/* Layer 2: Mask (Red Overlay) */}
        <canvas
          ref={maskRef}
          className="absolute top-0 left-0 opacity-60 mix-blend-multiply pointer-events-none"
          style={{ display: activeTool.includes('mask') || isProcessing ? 'block' : 'none' }}
        />

        {/* Layer 3: Temp Drawing */}
        <canvas ref={tempRef} className="absolute top-0 left-0 pointer-events-none hidden" />
      </div>

      {/* Overlay: Custom Cursor & UI helpers */}
      <canvas ref={cursorRef} className="absolute top-0 left-0 pointer-events-none z-10" />

      {/* Loading Overlay */}
      {isProcessing && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0B0E14]/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-[#0f121a]/90 p-8 rounded-3xl shadow-2xl border border-white/10 flex flex-col items-center max-w-sm text-center relative overflow-hidden">
            {/* Ambient Glow */}
            <div className="absolute -top-10 -left-10 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl animate-pulse" />

            <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-6 relative z-10 shadow-[0_0_15px_rgba(99,102,241,0.5)]"></div>
            <h3 className="text-xl font-bold text-white mb-2 relative z-10">Removing Object...</h3>
            <p className="text-gray-400 text-sm relative z-10">Analyzing textures & synthesizing pixels.</p>
          </div>
        </div>
      )}
    </div>
  );
};