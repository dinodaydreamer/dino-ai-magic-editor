import React, { useState, useEffect } from 'react';
import { PresetPrompt } from '../types';

interface PresetConfigModalProps {
  preset: PresetPrompt | null;
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (finalPrompt: string) => void;
}

const PresetConfigModal: React.FC<PresetConfigModalProps> = ({ preset, isOpen, onClose, onGenerate }) => {
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});

  // Reset fields when preset changes
  useEffect(() => {
    setFieldValues({});
  }, [preset]);

  if (!isOpen || !preset) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    let finalPrompt = preset.template;
    
    // Replace all placeholders {{key}} with user values
    if (preset.fields) {
      preset.fields.forEach(field => {
        const value = fieldValues[field.key] || '';
        finalPrompt = finalPrompt.replace(new RegExp(`{{${field.key}}}`, 'g'), value);
      });
    }

    onGenerate(finalPrompt);
    onClose();
  };

  const hasFields = preset.fields && preset.fields.length > 0;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
          <div className="flex items-center gap-3">
            <span className="text-yellow-400 p-2 bg-slate-800 rounded-lg border border-slate-700">
              {preset.icon}
            </span>
            <div>
              <h3 className="font-bold text-white text-lg">{preset.label}</h3>
              <p className="text-xs text-slate-400">Cấu hình chỉnh sửa</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-700 p-2 rounded-full transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* Description */}
          <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
             <p className="text-sm text-slate-300 italic">"{preset.description}"</p>
          </div>

          {/* Dynamic Fields */}
          {hasFields ? (
            <div className="space-y-4">
              {preset.fields!.map((field) => (
                <div key={field.key} className="space-y-1">
                  <label className="block text-sm font-medium text-yellow-500 uppercase tracking-wide">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={field.placeholder}
                    value={fieldValues[field.key] || ''}
                    onChange={(e) => setFieldValues(prev => ({ ...prev, [field.key]: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-yellow-500 focus:border-yellow-500 outline-none transition-all"
                    autoFocus={field.key === preset.fields![0].key}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-4">
              Chế độ này sẽ tự động áp dụng prompt tối ưu cho ảnh của bạn.
            </p>
          )}

          {/* Actions */}
          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-600 text-slate-300 font-medium hover:bg-slate-800 transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-xl bg-yellow-500 text-slate-900 font-bold hover:bg-yellow-400 transition-all shadow-lg shadow-yellow-500/20 hover:shadow-yellow-500/30"
            >
              Tạo ảnh ngay
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

export default PresetConfigModal;
