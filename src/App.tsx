import { useState, useEffect, useMemo } from 'react';
import HandTracker from './components/HandTracker';
import VirtualCursor from './components/VirtualCursor';
import DrawingCanvas from './components/DrawingCanvas';
import { CursorData } from './types';
import { Target, Trash2, Shield, Activity, Palette, PenTool } from 'lucide-react';

export default function App() {
    const [cursors, setCursors] = useState<CursorData[]>([]);
    const [clearCanvasTrigger, setClearCanvasTrigger] = useState(0);
    const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });
    const [activeColor, setActiveColor] = useState('rgba(34, 211, 238, 0.8)'); // Cyan default
    const [lineWidth, setLineWidth] = useState(4);

    const colors = [
        { label: 'CYAN', value: 'rgba(34, 211, 238, 0.8)', bg: 'bg-cyan-400', border: 'border-cyan-500' },
        { label: 'EMERALD', value: 'rgba(52, 211, 153, 0.8)', bg: 'bg-emerald-400', border: 'border-emerald-500' },
        { label: 'AMBER', value: 'rgba(251, 191, 36, 0.8)', bg: 'bg-amber-400', border: 'border-amber-500' },
        { label: 'ROSE', value: 'rgba(244, 63, 94, 0.8)', bg: 'bg-rose-400', border: 'border-rose-500' },
        { label: 'PURPLE', value: 'rgba(168, 85, 247, 0.8)', bg: 'bg-purple-400', border: 'border-purple-500' },
    ];

    const widths = [
        { label: 'FINE', value: 2 },
        { label: 'MEDIUM', value: 6 },
        { label: 'BOLD', value: 12 },
    ];

    useEffect(() => {
        const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Calculate pixel positions for cursors based on object-cover mapping of 640x480 video
    const mappedCursors = useMemo(() => {
        const videoAspect = 640 / 480;
        const windowAspect = windowSize.width / windowSize.height;
        let renderedWidth, renderedHeight, offsetX, offsetY;

        if (windowAspect > videoAspect) {
            renderedWidth = windowSize.width;
            renderedHeight = windowSize.width / videoAspect;
            offsetX = 0;
            offsetY = (windowSize.height - renderedHeight) / 2;
        } else {
            renderedHeight = windowSize.height;
            renderedWidth = windowSize.height * videoAspect;
            offsetX = (windowSize.width - renderedWidth) / 2;
            offsetY = 0;
        }

        return cursors.map(c => ({
            ...c,
            pixelPos: {
                x: offsetX + c.pos.x * renderedWidth,
                y: offsetY + c.pos.y * renderedHeight
            }
        }));
    }, [cursors, windowSize]);

    // Collision detection for virtual hover effect
    useEffect(() => {
        // Remove hover class from all previously hovered targets
        document.querySelectorAll('.virtual-hover').forEach(node => {
            node.classList.remove('virtual-hover');
        });

        // Add hover class to the newly hovered target if it exists
        mappedCursors.forEach(cursor => {
            const px = cursor.pixelPos.x;
            const py = cursor.pixelPos.y;
            
            const el = document.elementFromPoint(px, py);
            
            if (el) {
                const target = el.closest('[data-target="true"]');
                if (target) {
                    target.classList.add('virtual-hover');
                }
                
                // Trigger click on interactive elements if clicking
                if (cursor.isClicking) {
                   const clickable = el.closest('button, [role="button"]') as HTMLElement;
                   if (clickable && !clickable.dataset.clicked) {
                       clickable.click();
                       // Debounce clicks
                       clickable.dataset.clicked = "true";
                       setTimeout(() => {
                           delete clickable.dataset.clicked;
                       }, 500);
                   }
                }
            }
        });
    }, [mappedCursors]);

    return (
        <div className="relative h-screen w-full bg-slate-950 text-cyan-50 overflow-hidden font-mono selection:bg-cyan-500/30">
            {/* Background Camera */}
            <div className="absolute inset-0 z-0">
                <HandTracker onCursorsUpdate={setCursors} />
                {/* Holographic overlay */}
                <div className="absolute inset-0 bg-cyan-900/10 mix-blend-color-dodge pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(8,14,23,0.8)_100%)] pointer-events-none" />
                {/* Scanlines */}
                <div className="absolute inset-0 pointer-events-none opacity-10 bg-[linear-gradient(rgba(255,255,255,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%]" />
            </div>

            <DrawingCanvas cursors={mappedCursors} clearTrigger={clearCanvasTrigger} activeColor={activeColor} lineWidth={lineWidth} />
            
            {/* UI Overlay */}
            <div className="relative z-10 flex flex-col h-full p-6 lg:p-12 pointer-events-none">
                
                <header className="flex justify-between items-start">
                    <div className="flex items-center gap-4 border border-cyan-500/30 bg-slate-950/50 backdrop-blur-md p-4 rounded-xl shadow-[0_0_30px_rgba(6,182,212,0.15)]">
                        <Activity className="w-8 h-8 text-cyan-400 animate-pulse" />
                        <div>
                            <h1 className="text-xl font-bold text-cyan-50 tracking-widest uppercase">Optical Gesture System</h1>
                            <p className="text-cyan-400/70 text-xs tracking-wider">HOLOGRAPHIC DRAWING INTERFACE</p>
                        </div>
                    </div>
                    
                    <button 
                        data-target="true"
                        onClick={() => setClearCanvasTrigger(prev => prev + 1)}
                        className="pointer-events-auto bg-slate-950/50 border border-cyan-500/30 hover:bg-cyan-900/30 hover:border-cyan-400 text-cyan-400 px-6 py-3 rounded-xl flex items-center gap-3 transition-all cursor-pointer backdrop-blur-md shadow-[0_0_20px_rgba(6,182,212,0.1)] group focus:outline-none focus:ring-2 focus:ring-cyan-500 uppercase tracking-widest text-sm"
                    >
                        <Trash2 className="w-5 h-5 group-hover:text-rose-400 transition-colors" />
                        Purge Memory
                    </button>
                </header>

                <div className="flex-1 flex flex-col justify-center pointer-events-none max-w-[120px]">
                    <div className="bg-slate-950/50 border border-cyan-500/30 backdrop-blur-md p-4 rounded-2xl flex flex-col gap-8 pointer-events-auto">
                        
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center gap-2 text-cyan-500/70 text-[10px] font-bold tracking-widest uppercase">
                                <Palette className="w-4 h-4" /> Colors
                            </div>
                            {colors.map((c) => (
                                <button 
                                    key={c.label} 
                                    data-target="true" 
                                    onClick={() => setActiveColor(c.value)}
                                    className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center transition-all relative overflow-hidden group focus:outline-none cursor-pointer border ${c.border} ${activeColor === c.value ? 'bg-slate-800 scale-110 shadow-[0_0_15px_rgba(255,255,255,0.2)]' : 'bg-slate-950/40 hover:bg-slate-800'}`}
                                >
                                    <div className={`w-6 h-6 rounded-full ${c.bg} shadow-lg`} style={{boxShadow: `0 0 10px ${c.value}`}} />
                                </button>
                            ))}
                        </div>

                        <div className="w-full h-px bg-cyan-500/20" />

                        <div className="flex flex-col gap-3">
                            <div className="flex items-center gap-2 text-cyan-500/70 text-[10px] font-bold tracking-widest uppercase">
                                <PenTool className="w-4 h-4" /> Size
                            </div>
                            {widths.map((w) => (
                                <button 
                                    key={w.label} 
                                    data-target="true" 
                                    onClick={() => setLineWidth(w.value)}
                                    className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all relative overflow-hidden group focus:outline-none cursor-pointer border border-cyan-500/30 ${lineWidth === w.value ? 'bg-slate-800 scale-110 shadow-[0_0_15px_rgba(6,182,212,0.2)] text-cyan-300' : 'bg-slate-950/40 hover:bg-slate-800 text-cyan-600'}`}
                                >
                                    <div className="bg-current rounded-full" style={{ width: w.value * 2, height: w.value * 2 }} />
                                </button>
                            ))}
                        </div>
                        
                    </div>
                </div>

                <footer className="mt-auto flex justify-between text-cyan-500/50 text-xs tracking-widest">
                    <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4" />
                        <span>SYSTEM SECURE</span>
                    </div>
                    <div className="font-mono">
                        LAT: {mappedCursors[0]?.pixelPos.x.toFixed(1) || '000.0'} / LNG: {mappedCursors[0]?.pixelPos.y.toFixed(1) || '000.0'}
                    </div>
                </footer>
            </div>

            {mappedCursors.map((cursor, i) => (
                <VirtualCursor key={`${cursor.id}-${i}`} cursor={cursor} pixelPos={cursor.pixelPos} />
            ))}
        </div>
    );
}
