import { useEffect, useRef } from 'react';
import { CursorData } from '../types';

interface DrawingCanvasProps {
    cursors: (CursorData & { pixelPos: { x: number, y: number } })[];
    clearTrigger: number;
    activeColor: string;
    lineWidth: number;
}

export default function DrawingCanvas({ cursors, clearTrigger, activeColor, lineWidth }: DrawingCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const lastPositions = useRef<Record<number, {x: number, y: number}>>({});

    useEffect(() => {
        if (clearTrigger > 0 && canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            lastPositions.current = {};
        }
    }, [clearTrigger]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        cursors.forEach(cursor => {
            const currentPos = cursor.pixelPos;
            const lastPos = lastPositions.current[cursor.id];

            if (cursor.isClicking) {
                if (lastPos) {
                    ctx.beginPath();
                    ctx.moveTo(lastPos.x, lastPos.y);
                    ctx.lineTo(currentPos.x, currentPos.y);
                    ctx.strokeStyle = activeColor;
                    ctx.lineWidth = lineWidth;
                    ctx.lineCap = 'round';
                    // Glow effect
                    ctx.shadowBlur = lineWidth * 2;
                    ctx.shadowColor = ctx.strokeStyle;
                    ctx.stroke();
                    
                    // Reset shadow for other drawings if needed
                    ctx.shadowBlur = 0;
                }
                lastPositions.current[cursor.id] = currentPos;
            } else {
                delete lastPositions.current[cursor.id];
            }
        });
    }, [cursors]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const resizeCanvas = () => {
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const temp = ctx.getImageData(0, 0, canvas.width, canvas.height);
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            ctx.putImageData(temp, 0, 0);
        };
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        window.addEventListener('resize', resizeCanvas);
        return () => window.removeEventListener('resize', resizeCanvas);
    }, []);

    return (
        <canvas 
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-20"
        />
    );
}
