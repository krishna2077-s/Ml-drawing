import { useEffect, useRef, useState } from 'react';
import { CursorData } from '../types';
import { Camera as CameraIcon, Loader2 } from 'lucide-react';

interface HandTrackerProps {
    onCursorsUpdate: (cursors: CursorData[]) => void;
}

export default function HandTracker({ onCursorsUpdate }: HandTrackerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let hands: any = null;
        let isUnmounted = false;

        const init = async () => {
            if (isUnmounted) return;
            if (!window.Hands || !window.drawConnectors) {
                setTimeout(init, 500);
                return;
            }

            let stream: MediaStream | null = null;
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
            } catch (err: any) {
                console.error("Camera access denied or unavailable", err);
                setError("Camera access required. Please allow camera permissions (you may need to open the app in a new tab).");
                return;
            }

            const videoElement = videoRef.current;
            const canvasElement = canvasRef.current;
            if (!videoElement || !canvasElement) return;

            const canvasCtx = canvasElement.getContext('2d');
            if (!canvasCtx) return;

            hands = new window.Hands({
                locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
            });

            hands.setOptions({
                maxNumHands: 2,
                modelComplexity: 1,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5
            });

            let smoothedCursors: Record<string, {x: number, y: number}> = {};

            hands.onResults((results: any) => {
                if (isUnmounted) return;
                if (!isLoaded) {
                    setIsLoaded(true);
                }
                
                canvasCtx.save();
                canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

                // Mirror the canvas context visually
                canvasCtx.translate(canvasElement.width, 0);
                canvasCtx.scale(-1, 1);
                
                // Draw the video frame
                canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

                const newCursors: CursorData[] = [];
                const currentKeys = new Set<string>();

                if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
                    for (let i = 0; i < results.multiHandLandmarks.length; i++) {
                        const landmarks = results.multiHandLandmarks[i];
                        const handedness = results.multiHandedness ? results.multiHandedness[i] : null;
                        const handLabel = handedness ? handedness.label : 'Unknown';
                        
                        // ID by hand type and index
                        const idKey = `${handLabel}-${i}`;
                        currentKeys.add(idKey);

                        window.drawConnectors(canvasCtx, landmarks, window.HAND_CONNECTIONS, {color: 'rgba(34, 211, 238, 0.6)', lineWidth: 2});
                        window.drawLandmarks(canvasCtx, landmarks, {color: 'rgba(255, 255, 255, 0.8)', lineWidth: 1, radius: 2});

                        // Landmark 8 is the index finger tip
                        const indexTip = landmarks[8];
                        const thumbTip = landmarks[4];

                        if (indexTip && thumbTip) {
                            // Calculate distance between index and thumb to detect pinch/click
                            const dx = indexTip.x - thumbTip.x;
                            const dy = indexTip.y - thumbTip.y;
                            const distance = Math.sqrt(dx * dx + dy * dy);
                            
                            const isClicking = distance < 0.05;

                            const targetX = 1 - indexTip.x;
                            const targetY = indexTip.y;

                            // Apply EWMA (Exponentially Weighted Moving Average) smoothing
                            const alpha = 0.35; // Lower = smoother, Higher = more responsive
                            
                            if (!smoothedCursors[idKey]) {
                                smoothedCursors[idKey] = { x: targetX, y: targetY };
                            } else {
                                smoothedCursors[idKey].x += alpha * (targetX - smoothedCursors[idKey].x);
                                smoothedCursors[idKey].y += alpha * (targetY - smoothedCursors[idKey].y);
                            }

                            newCursors.push({
                                id: i,
                                handLabel,
                                pos: { x: smoothedCursors[idKey].x, y: smoothedCursors[idKey].y },
                                isClicking
                            });
                        }
                    }
                }
                
                // Cleanup lost hands
                Object.keys(smoothedCursors).forEach(key => {
                    if (!currentKeys.has(key)) {
                        delete smoothedCursors[key];
                    }
                });

                canvasCtx.restore();
                onCursorsUpdate(newCursors);
            });

            if (videoElement) {
                videoElement.srcObject = stream;
                await new Promise((resolve) => {
                    videoElement.onloadedmetadata = () => {
                        resolve(null);
                    };
                });
                videoElement.play();
            }

            let animationFrameId: number;
            let isProcessing = false;

            const processVideo = async () => {
                if (isUnmounted) return;
                
                if (!isProcessing && videoElement.readyState >= 2) {
                    isProcessing = true;
                    try {
                        await hands.send({image: videoElement});
                    } catch (e) {
                        console.error(e);
                    }
                    isProcessing = false;
                }
                animationFrameId = requestAnimationFrame(processVideo);
            };
            
            processVideo();
        };

        init();

        return () => {
            isUnmounted = true;
            if (videoRef.current && videoRef.current.srcObject) {
                const stream = videoRef.current.srcObject as MediaStream;
                stream.getTracks().forEach(track => track.stop());
            }
            if (hands) hands.close();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="absolute inset-0 w-full h-full bg-slate-950 overflow-hidden">
            {!isLoaded && !error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-cyan-500 z-50">
                    <Loader2 className="w-12 h-12 animate-spin mb-4 text-cyan-400" />
                    <p className="animate-pulse font-mono tracking-widest text-sm uppercase">Initializing Optical Sensors...</p>
                </div>
            )}
            
            {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-rose-400 bg-rose-950/20 p-8 text-center z-50 font-mono">
                    <CameraIcon className="w-16 h-16 mb-4 opacity-50" />
                    <p className="uppercase tracking-widest">{error}</p>
                </div>
            )}
            
            <video ref={videoRef} className="hidden" playsInline muted></video>
            <canvas 
                ref={canvasRef} 
                width="640" 
                height="480" 
                className={`w-full h-full object-cover ${isLoaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-1000`} 
            />
            
            {/* Scanner Overlay Line */}
            {isLoaded && (
                <div className="absolute top-0 left-0 w-full h-2 bg-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.6)] animate-scan pointer-events-none mix-blend-screen" />
            )}
        </div>
    );
}
