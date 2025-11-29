import React from 'react';
import { EditorMode } from '../types';

interface GeneratedDisplayProps {
  imageUrl: string | null;
  mode: EditorMode;
  errorMsg: string | null;
}

const GeneratedDisplay: React.FC<GeneratedDisplayProps> = ({ imageUrl, mode, errorMsg }) => {
  
  const downloadImage = () => {
    if (imageUrl) {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = `edited_image_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="relative w-full h-full min-h-[400px] bg-black/40 rounded-2xl border-2 border-dashed border-slate-700 flex items-center justify-center overflow-hidden">
      
      {mode === EditorMode.IDLE && !imageUrl && (
        <div className="text-center p-6 text-slate-500">
          <svg className="w-16 h-16 mx-auto mb-4 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p>Tải lên ảnh và nhập yêu cầu<br/>để xem kết quả tại đây</p>
        </div>
      )}

      {mode === EditorMode.PROCESSING && (
        <div className="flex flex-col items-center z-10">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-400 mb-4"></div>
          <p className="text-yellow-400 animate-pulse font-medium">Đang xử lý hình ảnh...</p>
        </div>
      )}

      {mode === EditorMode.ERROR && (
        <div className="text-center p-6 max-w-md text-red-400 bg-red-900/20 rounded-xl border border-red-900/50">
           <svg className="w-12 h-12 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="font-bold mb-1">Đã có lỗi xảy ra</p>
          <p className="text-sm opacity-90">{errorMsg}</p>
        </div>
      )}

      {imageUrl && (mode === EditorMode.SUCCESS || mode === EditorMode.IDLE) && (
        <div className="relative w-full h-full group">
          <img 
            src={imageUrl} 
            alt="Generated Result" 
            className="w-full h-full object-contain bg-slate-900" 
          />
          {/* Overlay Actions */}
          <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
             <button 
              onClick={downloadImage}
              className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 px-4 rounded-lg shadow-lg flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Tải về
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeneratedDisplay;