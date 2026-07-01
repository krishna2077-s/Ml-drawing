import { CursorData } from '../types';

interface VirtualCursorProps {
    key?: string | number;
    cursor: CursorData;
    pixelPos: { x: number, y: number };
}

export default function VirtualCursor({ cursor, pixelPos }: VirtualCursorProps) {
    return (
        <div
            className={`fixed top-0 left-0 z-50 pointer-events-none transition-transform duration-75 flex items-center justify-center ${cursor.isClicking ? 'scale-90' : 'scale-100'}`}
            style={{ 
                transform: `translate(${pixelPos.x}px, ${pixelPos.y}px) translate(-50%, -50%)`,
            }}
        >
            {/* Jarvis-like crosshair */}
            <div className={`relative flex items-center justify-center transition-colors duration-200 ${cursor.handLabel === 'Left' ? 'text-emerald-400' : 'text-cyan-400'} ${cursor.isClicking ? 'text-rose-400' : ''}`}>
                <div className="w-8 h-8 rounded-full border-2 border-current opacity-80" />
                <div className="absolute w-12 h-12 rounded-full border border-current border-dashed opacity-50 animate-[spin_3s_linear_infinite]" />
                <div className="absolute w-2 h-2 rounded-full bg-current shadow-[0_0_10px_currentColor]" />
                {/* Crosshair lines */}
                <div className="absolute w-16 h-[1px] bg-current opacity-40" />
                <div className="absolute h-16 w-[1px] bg-current opacity-40" />
            </div>
            
            {/* Label */}
            <div className="absolute top-8 text-xs font-mono font-bold tracking-widest text-cyan-400 shadow-cyan-500/50 drop-shadow-md whitespace-nowrap">
                {cursor.handLabel.toUpperCase()} {cursor.isClicking ? 'ACTIVE' : 'READY'}
            </div>
        </div>
    );
}
