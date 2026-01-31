import React from 'react';
import { ToolType, ToolSettings } from '../types';
import { Button } from './ui/button';
import { X, Activity, Droplets } from 'lucide-react';

interface ControlPanelProps {
  tool: ToolType;
  settings: ToolSettings;
  onSettingChange: (key: keyof ToolSettings, value: number) => void;
  onClose?: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  tool,
  settings,
  onSettingChange,
  onClose
}) => {
  return (
    <div className="w-full flex flex-col text-foreground p-5">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-sm font-bold flex items-center gap-2 tracking-tight uppercase text-zinc-400">
          <Activity className="w-4 h-4" />
          {tool === 'clone-stamp' ? 'Clone Source' : 'Brush Settings'}
        </h2>

        {/* Mobile Close Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="md:hidden text-muted-foreground"
        >
          <X className="w-5 h-5" />
        </Button>
      </div>

      <div className="space-y-6">
        {tool !== 'move' && (
          /* Brush Size Only - Complexity Reduced */
          <div className="space-y-3">
            <div className="flex justify-between text-xs font-mono uppercase tracking-widest text-zinc-500">
              <label>Size</label>
              <span className="text-white">{settings.size}px</span>
            </div>
            <div className="relative h-6 flex items-center">
              <div className="absolute inset-0 bg-white/5 rounded-full pointer-events-none" />
              <div
                className="absolute left-0 top-0 bottom-0 bg-indigo-600 rounded-full opacity-50 pointer-events-none transition-all duration-300"
                style={{ width: `${(settings.size / 200) * 100}%` }}
              />
              <input
                type="range"
                min="1"
                max="200"
                value={settings.size}
                onChange={(e) => onSettingChange('size', parseInt(e.target.value))}
                className="relative w-full h-6 appearance-none bg-transparent cursor-pointer z-10 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(255,255,255,0.5)] [&::-webkit-slider-thumb]:transition-all [&::-webkit-slider-thumb]:hover:scale-110"
              />
            </div>
          </div>
        )}

        {tool === 'clone-stamp' && (
          <div className="p-4 bg-white/5 rounded-xl border border-white/5">
            <h3 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-2">
              <Droplets className="w-3 h-3 text-cyan-400" /> Usage
            </h3>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              <strong className="text-cyan-300">Alt + Click</strong> to set source.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};