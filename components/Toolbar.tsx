import React from 'react';
import { ToolType } from '../types';
import { Move, Brush, Eraser, Stamp } from 'lucide-react';
import { cn } from '../utils/cn';
import { motion } from 'framer-motion';

interface ToolbarProps {
  activeTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  isProcessing: boolean;
  horizontal?: boolean;
  mobileDock?: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({ activeTool, onSelectTool, isProcessing, horizontal = false, mobileDock = false }) => {

  const tools: { id: ToolType; icon: React.FC<any>; label: string }[] = [
    { id: 'move', icon: Move, label: 'Pan' },
    { id: 'brush-mask', icon: Brush, label: 'Heal' },
    { id: 'clone-stamp', icon: Stamp, label: 'Clone' },
    { id: 'eraser-mask', icon: Eraser, label: 'Erase' },
  ];

  if (mobileDock) {
    return (
      <div className="flex w-full justify-between items-center gap-2">
        {tools.map((tool) => (
          <button
            key={tool.id}
            disabled={isProcessing}
            onClick={() => onSelectTool(tool.id)}
            className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-xl transition-all w-16",
              activeTool === tool.id ? "text-indigo-400" : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            <div className={cn(
              "p-2 rounded-full transition-all",
              activeTool === tool.id ? "bg-indigo-500/20 ring-1 ring-indigo-500/50" : "bg-transparent"
            )}>
              <tool.icon className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-medium">{tool.label}</span>
          </button>
        ))}
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "bg-black/40 backdrop-blur-xl border border-white/10 shadow-2xl flex items-center p-2 z-30",
        horizontal ? "flex-row rounded-full gap-2 px-4" : "flex-col rounded-full gap-4 py-4"
      )}
    >
      {tools.map((tool) => (
        <div key={tool.id} className="relative group">
          <button
            disabled={isProcessing}
            onClick={() => onSelectTool(tool.id)}
            className={cn(
              "p-3 rounded-full transition-all duration-300 relative flex items-center justify-center",
              activeTool === tool.id
                ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)] ring-1 ring-white/20"
                : "text-zinc-400 hover:bg-white/10 hover:text-white"
            )}
          >
            <tool.icon className="w-5 h-5" />

            {/* Horizontal Active Dot (Mobile) */}
            {activeTool === tool.id && horizontal && (
              <motion.div layoutId="active-dot-h" className="absolute -bottom-1 w-1 h-1 bg-indigo-400 rounded-full" />
            )}
          </button>

          {/* Tooltip */}
          {!horizontal && (
            <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 bg-black/80 backdrop-blur-md border border-white/10 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
              {tool.label}
            </div>
          )}
        </div>
      ))}
    </motion.div>
  );
};