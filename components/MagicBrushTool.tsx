import React, { useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { UploadedImage } from '../types';

interface MagicBrushToolProps {
  image: UploadedImage;
  onClear?: () => void;
}

export interface MagicBrushHandle {
  getMask: () => Promise<string>; // Returns base64 of the mask
}

const MagicBrushTool = forwardRef<MagicBrushHandle, MagicBrushToolProps>(({ image, onClear }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushSize, setBrushSize] = useState(40);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });

  // Initialize canvas size based on image
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    
    if (canvasRef.current) {
      canvasRef.current.width = img.naturalWidth;
      canvasRef.current.height = img.naturalHeight;
      // Clear canvas initially
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  // Expose getMask method to parent
  useImperativeHandle(ref, () => ({
    getMask: async () => {
      if (!canvasRef.current) return '';
      
      // Create a temporary canvas to generate the B/W mask
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = imageDimensions.width;
      tempCanvas.height = imageDimensions.height;
      const ctx = tempCanvas.getContext('2d');
      
      if (ctx) {
         // 1. Fill black (unmasked area / protected area)
         ctx.fillStyle = 'black';
         ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
         
         // 2. Draw the strokes from the visible canvas onto this one
         // The visible canvas has strokes (white color set in drawing function).
         ctx.drawImage(canvasRef.current, 0, 0);
         
         return tempCanvas.toDataURL('image/png').split(',')[1];
      }
      return '';
    }
  }));

  // Drawing Logic
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canvasRef.current || !containerRef.current) return null;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    // e.preventDefault(); // Creating issues with some browsers on touch
    setIsDrawing(true);
    const ctx = canvasRef.current?.getContext('2d');
    const coords = getCoordinates(e);
    if (ctx && coords) {
      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'white'; // Mask color MUST be white for Gemini usually
      ctx.lineWidth = brushSize * (imageDimensions.width / 1000 * 2); // Scale brush relative to image size
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    // e.preventDefault();
    const ctx = canvasRef.current?.getContext('2d');
    const coords = getCoordinates(e);
    if (ctx && coords) {
      ctx.lineTo(coords.x, coords.y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) ctx.closePath();
  };

  const clearCanvas = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    if (onClear) onClear();
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex items-center gap-4 bg-slate-800/50 p-3 rounded-xl border border-slate-700">
        <div className="flex-1">
          <label className="text-xs text-slate-400 mb-1 block uppercase tracking-wider font-semibold">Kích thước cọ: {brushSize}</label>
          <input 
            type="range" 
            min="5" 
            max="100" 
            value={brushSize} 
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
        </div>
        <button 
          onClick={clearCanvas}
          className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          Xóa Mask
        </button>
      </div>

      {/* Canvas Container */}
      <div 
        ref={containerRef}
        className="relative w-full rounded-xl overflow-hidden border border-slate-700 bg-black/40 flex justify-center group"
        style={{ touchAction: 'none' }} // Important for touch drawing
      >
        <img 
          src={image.previewUrl} 
          onLoad={handleImageLoad}
          alt="Canvas Base" 
          className="max-w-full max-h-[600px] object-contain pointer-events-none select-none"
        />
        
        {/* Drawing Canvas (Visual) */}
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="absolute top-0 left-0 w-full h-full cursor-crosshair opacity-50 mix-blend-screen"
          style={{ 
            width: '100%', 
            height: '100%',
            // We display the mask semi-transparently so user can see what they are covering.
            // Since we draw white, mix-blend-screen makes it look like a highlight.
          }}
        />
      </div>
      <p className="text-xs text-slate-500 text-center">
        Dùng chuột bôi trắng lên vùng cần chỉnh sửa.
      </p>
    </div>
  );
});

export default MagicBrushTool;