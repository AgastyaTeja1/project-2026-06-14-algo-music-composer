import { useEffect, useRef } from 'react';
import { audioEngine } from '../lib/audioEngine';

interface VisualizerProps {
  isPlaying: boolean;
}

export function Visualizer({ isPlaying }: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let hue = 240;

    const draw = () => {
      const { width, height } = canvas;
      const data = audioEngine.getAnalyserData();

      // Fade effect
      ctx.fillStyle = 'rgba(10, 10, 20, 0.2)';
      ctx.fillRect(0, 0, width, height);

      if (data && isPlaying) {
        hue = (hue + 0.3) % 360;
        const mid = height / 2;
        const sliceW = width / data.length;

        ctx.lineWidth = 2;
        ctx.strokeStyle = `hsl(${hue}, 80%, 65%)`;
        ctx.shadowColor = `hsl(${hue}, 80%, 65%)`;
        ctx.shadowBlur = 8;
        ctx.beginPath();

        for (let i = 0; i < data.length; i++) {
          const x = i * sliceW;
          const y = mid + (data[i] ?? 0) * mid;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Mirror
        ctx.strokeStyle = `hsla(${(hue + 40) % 360}, 70%, 55%, 0.4)`;
        ctx.beginPath();
        for (let i = 0; i < data.length; i++) {
          const x = i * sliceW;
          const y = mid - (data[i] ?? 0) * mid;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (!isPlaying) {
        // Idle flat line
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    const resizeObserver = new ResizeObserver(() => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    });

    resizeObserver.observe(canvas);
    animRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animRef.current);
      resizeObserver.disconnect();
    };
  }, [isPlaying]);

  return (
    <div className="relative w-full h-20 rounded-xl overflow-hidden border border-white/10 bg-[#0a0a14]">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        aria-label="Audio waveform visualizer"
        role="img"
      />
    </div>
  );
}
