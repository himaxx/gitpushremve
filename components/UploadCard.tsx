import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, Image as ImageIcon, Sparkles, FileUp, ScanLine } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { cn } from '../utils/cn';

interface UploadCardProps {
    onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const UploadCard = ({ onUpload }: UploadCardProps) => {
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(e.dataTransfer.files[0]);

            if (inputRef.current) {
                inputRef.current.files = dataTransfer.files;
                const event = {
                    target: inputRef.current,
                } as React.ChangeEvent<HTMLInputElement>;
                onUpload(event);
            }
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-xl mx-auto px-4"
        >
            <div className="relative group">
                {/* Holographic Glow Underlay */}
                <div className={cn(
                    "absolute -inset-0.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 rounded-[2rem] opacity-20 blur-xl transition-all duration-1000 group-hover:opacity-40",
                    isDragging ? "opacity-60 blur-2xl duration-200" : ""
                )} />

                <Card
                    className={cn(
                        "relative bg-black/80 backdrop-blur-3xl border border-white/10 overflow-hidden transition-all duration-500 min-h-[420px] flex flex-col items-center justify-center p-8 z-10 rounded-[2rem]",
                        isDragging ? "border-indigo-500/50 bg-indigo-900/10" : "hover:border-white/20"
                    )}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                >
                    {/* Scanning Line Animation */}
                    <motion.div
                        className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_rgba(34,211,238,0.5)] z-0"
                        animate={{ top: ["0%", "100%", "0%"] }}
                        transition={{ duration: 8, ease: "linear", repeat: Infinity }}
                        style={{ opacity: isDragging ? 0.8 : 0.2 }}
                    />

                    <div className="flex flex-col items-center text-center space-y-8 z-10 w-full relative">

                        <motion.div
                            animate={isDragging ? { scale: 1.1, rotate: 180 } : { scale: 1, rotate: 0 }}
                            transition={{ type: "spring", stiffness: 200, damping: 20 }}
                            className="w-28 h-28 relative flex items-center justify-center"
                        >
                            {/* Rotating Rings */}
                            <div className="absolute inset-0 border border-white/5 rounded-full animate-[spin_10s_linear_infinite]" />
                            <div className="absolute inset-2 border border-dashed border-white/10 rounded-full animate-[spin_15s_linear_infinite_reverse]" />
                            <div className="absolute inset-4 border border-white/5 rounded-full" />

                            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-500/10 to-cyan-500/10 flex items-center justify-center border border-white/10 shadow-inner backdrop-blur-md relative overflow-hidden group-hover:scale-105 transition-transform duration-500">
                                <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                <Upload className={cn("w-8 h-8 text-indigo-400 transition-all duration-300", isDragging ? "text-cyan-400 scale-110" : "group-hover:text-white")} />
                            </div>
                        </motion.div>

                        <div className="space-y-4 max-w-sm">
                            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter text-white">
                                Drop Zone
                            </h2>
                            <p className="text-zinc-400 text-lg">
                                Initiate upload sequence.<br />
                                <span className="text-sm opacity-60">Drag file or click to browse</span>
                            </p>
                        </div>

                        <Button
                            variant="premium"
                            size="lg"
                            onClick={() => inputRef.current?.click()}
                            className="w-full max-w-[220px] rounded-full h-14 text-base font-medium shadow-[0_0_30px_rgba(79,70,229,0.3)] hover:shadow-[0_0_50px_rgba(79,70,229,0.5)] border border-indigo-500/20 bg-black/40 backdrop-blur-md hover:bg-black/60 group/btn relative overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/50 via-purple-600/50 to-indigo-600/50 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500" />
                            <span className="relative flex items-center gap-2">
                                <ScanLine className="w-5 h-5" /> Select Image
                            </span>
                        </Button>

                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={onUpload}
                        />

                        <div className="flex items-center gap-4 text-xs font-mono text-zinc-600 uppercase tracking-widest pt-4">
                            <span>JPG</span>
                            <span>•</span>
                            <span>PNG</span>
                            <span>•</span>
                            <span>WEBP</span>
                        </div>
                    </div>

                    {/* Decorative Grid */}
                    <div className="absolute inset-0 opacity-[0.05] pointer-events-none"
                        style={{
                            backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
                            backgroundSize: '40px 40px'
                        }}
                    />
                </Card>
            </div>
        </motion.div>
    );
};
