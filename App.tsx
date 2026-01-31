import React, { useState } from 'react';
import { Toolbar } from './components/Toolbar';
import { Workspace } from './components/Workspace';
import { ControlPanel } from './components/ControlPanel';
import { ToolType, ToolSettings } from './types';
import { DEFAULT_SETTINGS } from './constants';
import { UploadCard } from './components/UploadCard';
import { FeatureHighlight } from './components/FeatureHighlight';
import { Brush, Undo, Redo, Settings, Download, Upload, Play, Wand2, Shield, Image as ImageIcon, Sparkles, ChevronLeft } from 'lucide-react';
import { cn } from './utils/cn';
import { Button } from './components/ui/button';
import { AnimatePresence, motion } from 'framer-motion';

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<ToolType>('brush-mask');
  const [toolSettings, setToolSettings] = useState<Record<string, ToolSettings>>(DEFAULT_SETTINGS);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [triggerInpaint, setTriggerInpaint] = useState(0);
  const [hasUndo, setHasUndo] = useState(false);
  const [showSettings, setShowSettings] = useState(true); // Desktop: Sidebar, Mobile: Sheet
  const [triggerUndo, setTriggerUndo] = useState(0);

  // File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setImageSrc(ev.target.result as string);
        }
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleToolChange = (tool: ToolType) => {
    setActiveTool(tool);
    // Auto-open settings if closed when switching tools
    if (!showSettings) setShowSettings(true);
  };

  const handleSettingChange = (key: keyof ToolSettings, value: number) => {
    setToolSettings(prev => ({
      ...prev,
      [activeTool]: { ...prev[activeTool], [key]: value }
    }));
  };

  const handleExport = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const link = document.createElement('a');
      link.download = `restored-${Date.now()}.png`;
      link.href = canvas.toDataURL();
      link.click();
    }
  };

  const handleUndo = () => {
    setTriggerUndo(prev => prev + 1);
  }

  const handleReset = () => {
    setImageSrc(null);
    setHasUndo(false);
  }

  // Auto-select brush tool when image loads
  React.useEffect(() => {
    if (imageSrc) {
      setActiveTool('brush-mask');
      // Ensure settings are closed by default for "simple flow" unless user opens them
      setShowSettings(false);
    }
  }, [imageSrc]);

  return (
    <div className="h-screen w-screen flex flex-col bg-black text-foreground overflow-hidden font-sans selection:bg-indigo-500/30">

      {/* Background Ambience */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 blur-[120px] rounded-full animate-float duration-[10s]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-cyan-600/10 blur-[120px] rounded-full animate-float duration-[15s]" />
      </div>

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 md:h-20 flex items-center justify-between px-4 md:px-8 z-50 pointer-events-none">
        <div className="pointer-events-auto bg-black/60 backdrop-blur-xl border border-white/10 rounded-full px-4 md:px-6 py-2 shadow-2xl flex items-center gap-4 transition-all hover:bg-black/70 hover:border-white/20">
          <div className="flex items-center gap-3 cursor-pointer" onClick={handleReset}>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 ring-1 ring-white/20 shrink-0">
              <Sparkles className="text-white w-4 h-4 fill-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold tracking-tight leading-none text-white text-sm md:text-base">Restorify</span>
              <span className="text-[10px] text-zinc-400 font-mono tracking-widest uppercase hidden md:block">Bio-Digital Lab</span>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto bg-black/60 backdrop-blur-xl border border-white/10 rounded-full px-4 py-2 shadow-2xl flex items-center gap-2">
          {imageSrc ? (
            <>
              <Button variant="ghost" size="icon" onClick={handleUndo} disabled={!hasUndo} className="h-8 w-8 text-zinc-400 hover:text-white rounded-full">
                <Undo className="w-4 h-4" />
              </Button>
              <div className="h-4 w-px bg-white/10 mx-1" />
              <Button variant="premium" size="sm" onClick={handleExport} className="h-8 rounded-full px-4 text-xs font-semibold shadow-indigo-500/20 shadow-lg border border-indigo-500/20">
                <span className="hidden md:inline">Export</span> <Download className="w-3 h-3 md:ml-2" />
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" className="h-8 rounded-full px-4 text-xs bg-white/5 border-white/10 hover:bg-white/10" onClick={() => document.getElementById('upload-input')?.click()}>
              <Upload className="w-3 h-3 mr-2" />
              Upload
            </Button>
          )}
          <input id="upload-input" type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden relative z-10 pt-16 md:pt-0 pb-[80px] md:pb-0">
        <AnimatePresence mode="wait">
          {imageSrc ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 relative w-full h-full flex"
            >
              {/* Left: Floating Toolbar (Desktop Only) */}
              <div className="absolute left-6 top-1/2 -translate-y-1/2 z-40 hidden md:block">
                <Toolbar
                  activeTool={activeTool}
                  onSelectTool={handleToolChange}
                  isProcessing={isProcessing}
                />
              </div>

              {/* Center: Workspace */}
              <div className="flex-1 relative z-0 h-full w-full bg-transparent">
                <Workspace
                  imageSrc={imageSrc}
                  activeTool={activeTool}
                  toolSettings={toolSettings[activeTool]}
                  isProcessing={isProcessing}
                  onProcessingStart={() => setIsProcessing(true)}
                  onProcessingEnd={() => setIsProcessing(false)}
                  triggerInpaint={triggerInpaint}
                  triggerUndo={triggerUndo}
                  onUndoAvailable={setHasUndo}
                />
              </div>

              {/* CENTRAL FLOATING ACTION BUTTON - "THE BIG BUTTON" */}
              {/* Logic: If tool is 'brush-mask' (Heal), show this button prominently at bottom center (above mobile dock) */}
              <AnimatePresence>
                {activeTool === 'brush-mask' && (
                  <motion.div
                    initial={{ y: 50, opacity: 0, scale: 0.8 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: 50, opacity: 0, scale: 0.8 }}
                    className="fixed bottom-24 md:bottom-12 left-1/2 -translate-x-1/2 z-40"
                  >
                    <Button
                      size="lg"
                      variant="premium"
                      onClick={() => setTriggerInpaint(prev => prev + 1)}
                      disabled={isProcessing}
                      className={cn(
                        "h-14 md:h-16 px-8 rounded-full shadow-[0_0_50px_rgba(79,70,229,0.4)] border border-white/20 text-base md:text-lg font-bold tracking-wide transition-all hover:scale-105 active:95",
                        isProcessing ? "w-16 px-0" : "min-w-[200px]"
                      )}
                    >
                      {isProcessing ? (
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                          <Sparkles className="w-6 h-6" />
                        </motion.div>
                      ) : (
                        <>
                          <Wand2 className="w-5 h-5 mr-3 fill-white" />
                          Remove Object
                        </>
                      )}
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Right: Floating Settings Panel (Desktop) */}
              <AnimatePresence>
                {showSettings && (
                  <motion.div
                    initial={{ x: 300, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 300, opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 200 }}
                    className="absolute right-6 top-24 bottom-6 z-40 w-72 hidden md:flex flex-col pointer-events-none"
                  >
                    <div className="pointer-events-auto w-full rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/10 bg-black/40 backdrop-blur-2xl h-auto max-h-[400px]">
                      <ControlPanel
                        tool={activeTool}
                        settings={toolSettings[activeTool]}
                        onSettingChange={handleSettingChange}
                        onClose={() => setShowSettings(false)}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Mobile Bottom Dock */}
              <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden flex flex-col pointer-events-none">
                {/* Settings Sheet (Slide up above dock) */}
                <div className={cn(
                  "pointer-events-auto bg-[#0f121a]/95 backdrop-blur-3xl border-t border-white/10 rounded-t-3xl transition-transform duration-300 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] overflow-hidden",
                  showSettings ? "translate-y-0" : "translate-y-full"
                )} style={{ maxHeight: '40vh' }}>
                  {/* Drag handle */}
                  <div className="w-full h-6 flex items-center justify-center bg-white/5 cursor-pointer active:bg-white/10" onClick={() => setShowSettings(false)}>
                    <div className="w-10 h-1 bg-zinc-600 rounded-full" />
                  </div>
                  <div className="overflow-y-auto max-h-[calc(40vh-1.5rem)]">
                    <ControlPanel
                      tool={activeTool}
                      settings={toolSettings[activeTool]}
                      onSettingChange={handleSettingChange}
                      onClose={() => setShowSettings(false)}
                    />
                  </div>
                </div>

                {/* Bottom Tools Bar */}
                <div className="pointer-events-auto h-20 bg-black/80 backdrop-blur-3xl border-t border-white/10 flex items-center justify-around px-4 pb-safe-area-inset-bottom">
                  <Toolbar
                    activeTool={activeTool}
                    onSelectTool={(t) => {
                      handleToolChange(t);
                      // Simple flow: selecting a tool just selects it.
                      // Settings don't auto-open to keep it clean.
                    }}
                    isProcessing={isProcessing}
                    horizontal
                    mobileDock
                  />

                  <div className="h-8 w-px bg-white/10 mx-2" />

                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className={cn(
                      "p-3 rounded-full transition-all relative flex flex-col items-center justify-center gap-1",
                      showSettings ? "text-indigo-400" : "text-zinc-400"
                    )}
                  >
                    <Settings className="w-5 h-5" />
                    <span className="text-[10px] font-medium">Config</span>
                  </button>
                </div>
              </div>

            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.5 }}
              className="w-full flex flex-col items-center justify-center p-6 relative z-10 overflow-y-auto"
            >
              <div className="w-full max-w-5xl flex flex-col items-center gap-12 py-12 md:py-24">
                <div className="text-center space-y-4 mb-4">
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-4"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>AI-Powered Image Restoration</span>
                  </motion.div>
                  <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-zinc-500">
                    Restore Perfection.
                  </h1>
                  <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed">
                    Remove unwanted objects, text, and defects in seconds with our state-of-the-art inpainting technology.
                  </p>
                </div>

                <UploadCard onUpload={handleFileUpload} />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full px-4 max-w-4xl pt-8">
                  <FeatureHighlight
                    icon={Wand2}
                    title="Smart Eraser"
                    description="Our neural engine automatically segments objects for pixel-perfect removal."
                    delay={0.4}
                  />
                  <FeatureHighlight
                    icon={ImageIcon}
                    title="Texture Gen"
                    description="Gap areas are synthesized with context-aware textures."
                    delay={0.5}
                  />
                  <FeatureHighlight
                    icon={Shield}
                    title="Local Privacy"
                    description="Zero data transfer. Your images are processed 100% on-device via WebAssembly."
                    delay={0.6}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default App;