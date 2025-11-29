import React from 'react';
import { OutputSettings } from '../types';

interface Props {
    settings: OutputSettings;
    setSettings: (s: OutputSettings) => void;
    disabled: boolean;
}

const OutputSettingsPanel: React.FC<Props> = ({ settings, setSettings, disabled }) => {
    const ratios = [
        { id: 'original', label: 'Gốc (Native)' },
        { id: '1:1', label: 'Vuông (1:1)' },
        { id: '16:9', label: 'Ngang (16:9)' },
        { id: '9:16', label: 'Dọc (9:16)' },
        { id: '4:3', label: '4:3' },
        { id: '3:4', label: '3:4' },
    ];

    const resolutions = [
        { id: '1K', label: 'Tiêu chuẩn (1K)' },
        { id: '2K', label: 'Cao cấp (2K)' },
        { id: '4K', label: 'Siêu nét (4K)' },
    ];

    const updateRatio = (ratio: any) => setSettings({ ...settings, ratio });
    const updateModel = (model: 'flash' | 'pro') => setSettings({ ...settings, model });
    const updateResolution = (resolution: '1K' | '2K' | '4K') => setSettings({ ...settings, resolution });

    return (
        <div className="space-y-5 bg-slate-900/50 p-4 rounded-xl border border-slate-700/50">
            
            {/* Model Selector */}
            <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    Chọn Model AI
                </label>
                <div className="grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={() => updateModel('flash')}
                        disabled={disabled}
                        className={`
                            flex flex-col items-center p-3 rounded-xl border transition-all text-center
                            ${settings.model === 'flash'
                                ? 'bg-slate-800 border-yellow-500 text-yellow-400 shadow-[0_0_10px_rgba(234,179,8,0.2)]' 
                                : 'bg-slate-800/50 border-slate-700 text-slate-500 hover:bg-slate-800 hover:border-slate-600'
                            }
                            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                        `}
                    >
                        <span className="font-bold text-sm">Nano Banana</span>
                        <span className="text-[10px] opacity-70">Nhanh • Tốc độ</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => updateModel('pro')}
                        disabled={disabled}
                        className={`
                            flex flex-col items-center p-3 rounded-xl border transition-all text-center
                            ${settings.model === 'pro'
                                ? 'bg-slate-800 border-purple-500 text-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.2)]' 
                                : 'bg-slate-800/50 border-slate-700 text-slate-500 hover:bg-slate-800 hover:border-slate-600'
                            }
                            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                        `}
                    >
                        <span className="font-bold text-sm">PRO</span>
                        <span className="text-[10px] opacity-70">Chi tiết cao • HD</span>
                    </button>
                </div>
            </div>
            
            {/* Resolution Selector (Only for PRO) */}
            {settings.model === 'pro' && (
                <div className="animate-fade-in">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                         <svg className="w-4 h-4 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        Độ phân giải (PRO)
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        {resolutions.map(res => (
                            <button
                                key={res.id}
                                type="button"
                                onClick={() => updateResolution(res.id as any)}
                                disabled={disabled}
                                className={`
                                    py-2 px-2 rounded-lg border transition-all text-[10px] sm:text-xs font-bold truncate
                                    ${settings.resolution === res.id
                                        ? 'bg-purple-500/20 border-purple-500 text-purple-400'
                                        : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800'
                                    }
                                     ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                                `}
                            >
                                {res.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Ratio Selector */}
            <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                    Tỉ lệ khung hình
                </label>
                <div className="grid grid-cols-3 gap-2">
                    {ratios.map(r => (
                        <button
                            key={r.id}
                            type="button"
                            onClick={() => updateRatio(r.id)}
                            disabled={disabled}
                            className={`
                                py-2 px-2 text-xs rounded-lg border transition-all truncate
                                ${settings.ratio === r.id 
                                    ? 'bg-orange-500/20 border-orange-500 text-orange-400 font-bold' 
                                    : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800'
                                }
                                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                            `}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default OutputSettingsPanel;