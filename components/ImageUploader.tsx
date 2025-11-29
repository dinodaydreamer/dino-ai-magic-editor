import React, { useCallback, useState } from 'react';
import { UploadedImage } from '../types';
import { fileToBase64 } from '../services/geminiService';

interface ImageUploaderProps {
  images: UploadedImage[];
  setImages: React.Dispatch<React.SetStateAction<UploadedImage[]>>;
  maxImages: number;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ images, setImages, maxImages }) => {
  const [isDragging, setIsDragging] = useState(false);

  const processFiles = useCallback(async (incomingFiles: File[]) => {
      const remainingSlots = maxImages - images.length;
      if (remainingSlots <= 0) return;

      const filesToProcess = incomingFiles.slice(0, remainingSlots);
      const processedImages: UploadedImage[] = [];

      for (const file of filesToProcess) {
        if (!file.type.startsWith('image/')) continue;
        
        try {
          const base64 = await fileToBase64(file);
          processedImages.push({
            file,
            previewUrl: URL.createObjectURL(file),
            base64,
            mimeType: file.type
          });
        } catch (e) {
          console.error("Failed to process file", file.name, e);
        }
      }

      setImages(prev => [...prev, ...processedImages]);
  }, [images.length, maxImages, setImages]);
  
  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const newFiles = Array.from(event.target.files);
      await processFiles(newFiles);
      // Reset input value to allow selecting the same file again if needed
      event.target.value = ''; 
    }
  }, [processFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const newFiles = Array.from(e.dataTransfer.files);
      await processFiles(newFiles);
    }
  }, [processFiles]);

  const removeImage = (index: number) => {
    setImages(prev => {
      const newImages = [...prev];
      URL.revokeObjectURL(newImages[index].previewUrl);
      newImages.splice(index, 1);
      return newImages;
    });
  };

  return (
    <div className="w-full space-y-4">
      {/* Upload Area */}
      {images.length < maxImages && (
        <div 
          className="relative group"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <label 
            htmlFor="file-upload" 
            className={`
              flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300
              ${isDragging 
                ? 'border-yellow-400 bg-slate-800 shadow-[0_0_20px_rgba(250,204,21,0.3)] scale-[1.02]' 
                : 'border-slate-600 bg-slate-800/50 hover:bg-slate-800 hover:border-yellow-400'
              }
            `}
          >
            <div className="flex flex-col items-center justify-center pt-5 pb-6 pointer-events-none">
              <svg 
                className={`w-10 h-10 mb-3 transition-colors ${isDragging ? 'text-yellow-400' : 'text-slate-400 group-hover:text-yellow-400'}`} 
                fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
              </svg>
              <p className="mb-2 text-sm text-slate-400">
                <span className="font-semibold text-white">Nhấn để tải lên</span> hoặc kéo thả ảnh
              </p>
              <p className="text-xs text-slate-500">
                PNG, JPG (Tối đa {maxImages} ảnh)
              </p>
            </div>
            <input 
              id="file-upload" 
              type="file" 
              className="hidden" 
              multiple 
              accept="image/*"
              onChange={handleFileChange} 
            />
          </label>
          {isDragging && (
             <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
               <div className="bg-slate-900/90 text-yellow-400 px-4 py-2 rounded-lg border border-yellow-500 shadow-xl font-medium animate-pulse">
                 Thả {maxImages - images.length} ảnh vào đây
               </div>
             </div>
          )}
        </div>
      )}

      {/* Preview Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {images.map((img, idx) => (
            <div key={idx} className="relative group rounded-xl overflow-hidden aspect-square border border-slate-700 bg-slate-900">
              <img 
                src={img.previewUrl} 
                alt={`Preview ${idx}`} 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
              <button 
                onClick={() => removeImage(idx)}
                className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 transform group-hover:scale-100 scale-75 shadow-lg"
                title="Xóa ảnh"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-2 pt-4">
                 <p className="text-[10px] text-slate-300 truncate text-center font-medium">{img.file.name}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUploader;