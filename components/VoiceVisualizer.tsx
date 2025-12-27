
import React, { useEffect, useRef } from 'react';

interface VoiceVisualizerProps {
  isActive: boolean;
  stream: MediaStream | null;
}

const VoiceVisualizer: React.FC<VoiceVisualizerProps> = ({ isActive, stream }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isActive || !stream || !canvasRef.current) return;

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyzer = audioCtx.createAnalyser();
    analyzer.fftSize = 256;
    analyzer.smoothingTimeConstant = 0.7;
    source.connect(analyzer);

    const bufferLength = analyzer.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    let animationId: number;

    const draw = () => {
      animationId = requestAnimationFrame(draw);
      analyzer.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      const midY = height / 2;

      // Calculate average intensity for global glow
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) sum += dataArray[i];
      const intensity = sum / bufferLength / 255;

      // Draw three layers of waves for a premium feel
      const drawWave = (offset: number, color: string, scale: number, opacity: number, speed: number) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.globalAlpha = opacity;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 15 * intensity;
        ctx.shadowColor = color;

        const time = Date.now() * 0.002 * speed;

        for (let i = 0; i <= width; i += 2) {
          const index = Math.floor((i / width) * (bufferLength / 2));
          const freqIntensity = dataArray[index] / 255;
          const amplitude = freqIntensity * (height / 2.2) * scale;
          
          // Combine sine waves with frequency data for an organic look
          const sinWave = Math.sin((i * 0.02) + time + offset) * 5;
          const y = midY + (Math.sin((i * 0.01) + time * 0.5) * amplitude) + sinWave;
          
          if (i === 0) ctx.moveTo(i, y);
          else ctx.lineTo(i, y);
        }
        ctx.stroke();
      };

      drawWave(0, '#6366f1', 0.6, 0.3, 1); // Background deep indigo
      drawWave(Math.PI / 2, '#818cf8', 0.9, 0.5, 1.2); // Mid purple-blue
      drawWave(Math.PI, '#a5b4fc', 1.2, 0.8, 0.8); // Foreground light indigo
      
      ctx.globalAlpha = 1.0;
      ctx.shadowBlur = 0;
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      audioCtx.close();
    };
  }, [isActive, stream]);

  return (
    <div className="flex items-center justify-center w-full h-full bg-slate-900/40 rounded-2xl border border-indigo-500/20 overflow-hidden shadow-inner relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-indigo-500/5 to-transparent pointer-events-none group-hover:via-indigo-500/10 transition-colors duration-1000"></div>
      <canvas 
        ref={canvasRef} 
        className="w-full h-full" 
        width={400} 
        height={80} 
      />
    </div>
  );
};

export default VoiceVisualizer;
