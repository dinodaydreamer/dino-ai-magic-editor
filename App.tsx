import React, { useState, useRef, useEffect } from 'react';
import ImageUploader from './components/ImageUploader';
import PresetButtons from './components/PresetButtons';
import GeneratedDisplay from './components/GeneratedDisplay';
import PresetConfigModal from './components/PresetConfigModal';
import MagicBrushTool, { MagicBrushHandle } from './components/MagicBrushTool';
import FilterGrid, { FilterOption } from './components/FilterGrid';
import OutputSettingsPanel from './components/OutputSettingsPanel';
import WorkflowEditor from './components/WorkflowEditor';
import { UploadedImage, EditorMode, PresetPrompt, OutputSettings } from './types';
import { generateEditedImage, describeImageStyle, analyzeBackgroundContent, checkApiKeyValidity } from './services/geminiService';

// --- SYSTEM PROMPTS FOR CONSISTENCY ---
const IDENTITY_GUARD = `
CRITICAL IDENTITY PRESERVATION PROTOCOL:
1. FACE LOCK: The face in the output image MUST be a 100% match to the Subject Image provided.
2. FEATURE ACCURACY: Do NOT alter the eye shape, nose structure, mouth shape, or jawline.
3. RECOGNIZABILITY: The person must be immediately recognizable as the exact same person from the input.
4. If changing style (e.g. to 3D or Anime), preserve the unique facial characteristics within that style.
5. If changing environment/clothing, the head and face structure must remain unchanged.
`;

const App: React.FC = () => {
  // Initialize state
  const [apiKey, setApiKey] = useState('');
  const [isKeyVerified, setIsKeyVerified] = useState(false); 
  const [keyStatus, setKeyStatus] = useState<'idle' | 'validating' | 'valid' | 'invalid'>('idle');

  const [activeTab, setActiveTab] = useState<'standard' | 'magic_bg' | 'magic_brush' | 'magic_concept' | 'dark_room' | 'upscale' | 'workflow'>('standard');

  // Global Output Settings
  const [outputSettings, setOutputSettings] = useState<OutputSettings>({
    model: 'flash',
    ratio: 'original',
    resolution: '1K'
  });

  // Standard & Subject Images
  const [images, setImages] = useState<UploadedImage[]>([]);
  // Background Image for Magic Mode
  const [bgImages, setBgImages] = useState<UploadedImage[]>([]);
  
  // Magic Brush Images
  const [brushImages, setBrushImages] = useState<UploadedImage[]>([]);
  const magicBrushRef = useRef<MagicBrushHandle>(null);
  
  // Magic Concept Images
  const [conceptFaceImages, setConceptFaceImages] = useState<UploadedImage[]>([]);
  const [conceptStyleImages, setConceptStyleImages] = useState<UploadedImage[]>([]);

  // Dark Room Images
  const [darkRoomImages, setDarkRoomImages] = useState<UploadedImage[]>([]); // Target Image
  const [styleRefImages, setStyleRefImages] = useState<UploadedImage[]>([]); // Reference Image for Match
  const [selectedFilter, setSelectedFilter] = useState<FilterOption | null>(null);
  // Dark Room Mode: 'filter' or 'match'
  const [darkRoomMode, setDarkRoomMode] = useState<'filter' | 'match'>('filter');

  // Upscale Images
  const [upscaleImages, setUpscaleImages] = useState<UploadedImage[]>([]);
  const [upscaleRes, setUpscaleRes] = useState<'2K' | '4K'>('2K');

  const [prompt, setPrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [mode, setMode] = useState<EditorMode>(EditorMode.IDLE);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState<string>('Đang xử lý...');
  
  // Modal state
  const [selectedPreset, setSelectedPreset] = useState<PresetPrompt | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // --- INITIALIZATION & KEY HANDLING ---
  useEffect(() => {
    const checkKey = async () => {
      // 1. Priority: Check LocalStorage (User entered key previously)
      const storedKey = localStorage.getItem('user_gemini_key');
      if (storedKey) {
          setApiKey(storedKey);
          setIsKeyVerified(true);
          return;
      }

      // 2. Check process.env (Developer key)
      if (process.env.API_KEY) {
        setApiKey(process.env.API_KEY);
        // Assume env key is valid initially, validator will run
        setIsKeyVerified(true);
        return;
      }

      // 3. Check AI Studio Context
      if ((window as any).aistudio) {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        if (hasKey) {
             setIsKeyVerified(true);
        }
      }
    };
    checkKey();
  }, []);

  // Update LocalStorage and Validate Key on Change
  useEffect(() => {
    // 1. Save to local storage
    if (apiKey && apiKey.length > 10) {
        localStorage.setItem('user_gemini_key', apiKey);
    }

    // 2. Validation Logic (Debounced)
    const timeoutId = setTimeout(async () => {
        if (!apiKey) {
            setKeyStatus('idle');
            return;
        }
        if (apiKey.length < 20) {
             setKeyStatus('idle'); // Too short to bother checking
             return;
        }

        setKeyStatus('validating');
        const isValid = await checkApiKeyValidity(apiKey);
        setKeyStatus(isValid ? 'valid' : 'invalid');
        
        // If on welcome screen and valid, auto-verify
        if (isValid && !isKeyVerified) {
             setIsKeyVerified(true);
        }

    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [apiKey, isKeyVerified]);

  const handleLinkGeminiKey = async () => {
    if ((window as any).aistudio) {
      try {
        const success = await (window as any).aistudio.openSelectKey();
        if (success) {
           if (process.env.API_KEY) {
               setApiKey(process.env.API_KEY);
           }
           setIsKeyVerified(true);
        }
      } catch (e) {
        console.error("Failed to select key", e);
      }
    } else {
      alert("Tính năng này chỉ khả dụng trong môi trường Google AI Studio.");
    }
  };

  const handleManualKeySubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (keyStatus === 'valid') {
          setIsKeyVerified(true);
      } else if (keyStatus === 'invalid') {
          alert("API Key không hợp lệ. Vui lòng kiểm tra lại.");
      } else {
          // If status is idle but length is good, force verify
          if (apiKey.length > 30) {
             setIsKeyVerified(true);
          } else {
             alert("Vui lòng nhập API Key hợp lệ.");
          }
      }
  };

  const handleKeyInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setApiKey(e.target.value);
  };

  const handleLogout = () => {
      localStorage.removeItem('user_gemini_key');
      setIsKeyVerified(false);
      setApiKey('');
      setKeyStatus('idle');
      setGeneratedImage(null);
      setMode(EditorMode.IDLE);
  };

  // Ensure we always have the latest key
  const getEffectiveKey = (): string => {
      if (apiKey) return apiKey;
      if (process.env.API_KEY) return process.env.API_KEY;
      return '';
  };

  const handleApiError = (err: any) => {
    console.error(err);
    let msg = err.message || "Đã xảy ra lỗi không xác định.";
    setErrorMsg(msg);
    setMode(EditorMode.ERROR);
  };

  // --- GENERATION HANDLERS ---
  const handleGenerate = async (customPrompt?: string) => {
    const finalPrompt = customPrompt || prompt;
    const currentKey = getEffectiveKey();
    
    if (!currentKey.trim()) { setErrorMsg("Vui lòng nhập API Key."); setMode(EditorMode.ERROR); return; }
    if (images.length === 0) { setErrorMsg("Vui lòng tải lên ít nhất một ảnh."); setMode(EditorMode.ERROR); return; }
    if (!finalPrompt.trim()) { setErrorMsg("Vui lòng nhập mô tả hoặc chọn mẫu."); setMode(EditorMode.ERROR); return; }

    setMode(EditorMode.PROCESSING);
    setLoadingText(`Đang xử lý với ${outputSettings.model === 'pro' ? 'PRO' : 'Nano Banana'}...`);
    setErrorMsg(null);
    
    try {
      const strictPrompt = `${IDENTITY_GUARD}\nTASK: Image Editing / Generation\nINPUT: The provided image(s) are the source.\nINSTRUCTION: ${finalPrompt}\nEnsure the subject's identity remains consistent.`;
      const resultUrl = await generateEditedImage(currentKey, images, strictPrompt, outputSettings);
      setGeneratedImage(resultUrl);
      setMode(EditorMode.SUCCESS);
    } catch (err: any) { handleApiError(err); }
  };

  const handleMagicMerge = async () => {
    const currentKey = getEffectiveKey();
    if (!currentKey.trim()) { setErrorMsg("Vui lòng nhập API Key."); setMode(EditorMode.ERROR); return; }
    if (images.length === 0 || bgImages.length === 0) { setErrorMsg("Thiếu ảnh chủ thể hoặc nền."); setMode(EditorMode.ERROR); return; }

    setMode(EditorMode.PROCESSING);
    setErrorMsg(null);
    try {
      // Step 1: Analyze the Background Image
      setLoadingText("Bước 1/2: Đang phân tích không gian và ánh sáng ảnh nền (Vision)...");
      const bgDescription = await analyzeBackgroundContent(currentKey, bgImages[0]);
      
      // Step 2: Pass 1 - Initial Composition
      // We pass the Subject Image and ask AI to place it in the described environment
      setLoadingText("Bước 1/2: Đang tạo bố cục (Initial Merge)...");
      const mergePrompt = `${IDENTITY_GUARD}\nTASK: Photorealistic Composition.\nTARGET ENVIRONMENT DESCRIPTION: "${bgDescription}"\nINSTRUCTIONS: Create a new image placing the subject into this described environment. \n${prompt.trim()}`;
      
      // Use Subject Image as base
      const pass1ResultUrl = await generateEditedImage(currentKey, images, mergePrompt, outputSettings);
      
      // Step 3: Pass 2 - Refine Lighting & Shadows
      // We take the result of Pass 1 and refine it
      setLoadingText("Bước 2/2: Đang hòa trộn ánh sáng và tạo bóng đổ (Refining)...");
      
      // Convert Data URL to UploadedImage for the next API call
      const pass1Base64 = pass1ResultUrl.split(',')[1];
      const pass1Image: UploadedImage = {
          file: new File([], 'pass1.png'),
          previewUrl: pass1ResultUrl,
          base64: pass1Base64,
          mimeType: 'image/png'
      };

      const refinePrompt = `TASK: Final Image Refinement.\nINPUT: Composite Image.\nINSTRUCTIONS: Fix the lighting contact points. Add realistic contact shadows under the subject. Ensure color grading matches between subject and background perfectly. Perform Ambient Occlusion pass. Make it look 100% real.`;
      
      const finalResultUrl = await generateEditedImage(currentKey, [pass1Image], refinePrompt, outputSettings);
      
      setGeneratedImage(finalResultUrl);
      setMode(EditorMode.SUCCESS);
    } catch (err: any) { handleApiError(err); }
  };

  const handleMagicBrushEdit = async () => {
    const currentKey = getEffectiveKey();
    if (!currentKey.trim() || brushImages.length === 0 || !prompt.trim()) { setErrorMsg("Thiếu thông tin đầu vào."); setMode(EditorMode.ERROR); return; }
    setMode(EditorMode.PROCESSING);
    setLoadingText("Đang thực hiện chỉnh sửa vùng chọn...");
    setErrorMsg(null);
    try {
      let maskBase64 = '';
      if (magicBrushRef.current) maskBase64 = await magicBrushRef.current.getMask();
      if (!maskBase64) throw new Error("Vui lòng bôi (tô) lên vùng ảnh cần chỉnh sửa.");
      
      const maskImageObj: UploadedImage = { file: new File([], 'mask.png'), previewUrl: '', base64: maskBase64, mimeType: 'image/png' };
      const editingPrompt = `Inpainting Task.\nInput 1: Original. Input 2: Mask.\n${IDENTITY_GUARD}\nTask: Modify ONLY masked area: ${prompt.trim()}`;
      const resultUrl = await generateEditedImage(currentKey, [brushImages[0], maskImageObj], editingPrompt, outputSettings);
      setGeneratedImage(resultUrl);
      setMode(EditorMode.SUCCESS);
    } catch (err: any) { handleApiError(err); }
  };

  const handleMagicConceptSwap = async () => {
    const currentKey = getEffectiveKey();
    if (!currentKey.trim() || conceptFaceImages.length === 0 || conceptStyleImages.length === 0) { setErrorMsg("Thiếu ảnh đầu vào."); setMode(EditorMode.ERROR); return; }
    setMode(EditorMode.PROCESSING);
    setErrorMsg(null);
    try {
      setLoadingText("Đang phân tích phong cách Concept...");
      const conceptDescription = await describeImageStyle(currentKey, conceptStyleImages[0]);
      setLoadingText(`Đang tạo ảnh (${outputSettings.model === 'pro' ? 'PRO' : 'Nano Banana'})...`);
      const swapPrompt = `[Role: Expert AI Photographer]\n${IDENTITY_GUARD}\nTASK: Generate image.\nSOURCE IDENTITY: Provided face.\nTARGET STYLE: ${conceptDescription}\nUSER INSTRUCTION: ${prompt.trim()}`;
      const resultUrl = await generateEditedImage(currentKey, conceptFaceImages, swapPrompt, outputSettings);
      setGeneratedImage(resultUrl);
      setMode(EditorMode.SUCCESS);
    } catch (err: any) { handleApiError(err); }
  };

  const handleDarkRoomGen = async () => {
    const currentKey = getEffectiveKey();
    if (!currentKey.trim() || darkRoomImages.length === 0) { setErrorMsg("Thiếu dữ liệu."); setMode(EditorMode.ERROR); return; }
    setMode(EditorMode.PROCESSING);
    setErrorMsg(null);
    try {
      let finalPrompt = '';
      let inputImages = darkRoomImages;
      if (darkRoomMode === 'filter' && selectedFilter) {
        setLoadingText(`Đang áp dụng filter: ${selectedFilter.name}...`);
        finalPrompt = `Color Grading Task.\nTarget Style: ${selectedFilter.name} (${selectedFilter.prompt})\n${IDENTITY_GUARD}\nONLY modify colors. ${prompt.trim()}`;
      } else if (darkRoomMode === 'match' && styleRefImages.length > 0) {
        setLoadingText(`Đang đồng nhất màu sắc (Style Match)...`);
        inputImages = [...darkRoomImages, ...styleRefImages];
        finalPrompt = `Color Grading & Style Transfer.\nImage 1: Target. Image 2: Reference.\nTASK: Apply Reference style (color/grain/light) to Target.\n${IDENTITY_GUARD}\n${prompt.trim()}`;
      } else { throw new Error("Chưa chọn Filter hoặc ảnh tham chiếu."); }
      const resultUrl = await generateEditedImage(currentKey, inputImages, finalPrompt, outputSettings);
      setGeneratedImage(resultUrl);
      setMode(EditorMode.SUCCESS);
    } catch (err: any) { handleApiError(err); }
  };

  const handleUpscale = async () => {
      const currentKey = getEffectiveKey();
      if (!currentKey.trim() || upscaleImages.length === 0) { setErrorMsg("Thiếu ảnh."); setMode(EditorMode.ERROR); return; }
      setMode(EditorMode.PROCESSING);
      setLoadingText(`Đang Upscale lên ${upscaleRes}...`);
      setErrorMsg(null);
      try {
          const upscaleSettings: OutputSettings = { model: 'pro', ratio: 'original', resolution: upscaleRes };
          const upscalePrompt = `TASK: Upscale & Remaster to ${upscaleRes}.\nINPUT: Provided image.\nINSTRUCTIONS: Sharpen details, fix artifacts. Preserve identity strictly.\n${prompt.trim()}`;
          const resultUrl = await generateEditedImage(currentKey, upscaleImages, upscalePrompt, upscaleSettings);
          setGeneratedImage(resultUrl);
          setMode(EditorMode.SUCCESS);
      } catch (err: any) { handleApiError(err); }
  };

  const handlePresetClick = (preset: PresetPrompt) => {
    setSelectedPreset(preset);
    if (preset.fields && preset.fields.length > 0) setIsModalOpen(true);
    else { setPrompt(preset.template); handleGenerate(preset.template); }
  };
  const handleModalGenerate = (finalPrompt: string) => { setPrompt(finalPrompt); handleGenerate(finalPrompt); };
  
  const handleReset = () => {
      setImages([]); setBgImages([]); setBrushImages([]); setConceptFaceImages([]); setConceptStyleImages([]);
      setDarkRoomImages([]); setStyleRefImages([]); setUpscaleImages([]);
      setPrompt(''); setGeneratedImage(null); setMode(EditorMode.IDLE); setErrorMsg(null);
      setIsModalOpen(false); setSelectedPreset(null); setSelectedFilter(null);
  };

  // --- UI HELPER: API STATUS ICON ---
  const getKeyStatusIcon = () => {
      switch(keyStatus) {
          case 'validating': return <div className="w-4 h-4 rounded-full border-2 border-slate-500 border-t-white animate-spin"></div>;
          case 'valid': return <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>;
          case 'invalid': return <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>;
          default: return null;
      }
  };

  // --- RENDER: WELCOME SCREEN (If no Key) ---
  if (!isKeyVerified) {
      return (
          <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 relative overflow-hidden">
              {/* Background Effects */}
              <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                  <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-orange-600/20 rounded-full blur-[120px] animate-pulse"></div>
                  <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse" style={{animationDelay: '2s'}}></div>
              </div>

              <div className="relative z-10 w-full max-w-lg bg-slate-900/80 backdrop-blur-xl border border-slate-700 p-8 rounded-3xl shadow-2xl">
                  <div className="text-center mb-8">
                      <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl shadow-lg mb-4">
                        <svg className="w-10 h-10 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M20 14H18V12H16V10H14V8H10V6H8V4H2V12H4V14H6V16H8V18H10V20H18V18H20V14ZM10 10H12V12H10V10Z" /></svg>
                      </div>
                      <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">DINO AI <span className="text-orange-500">EDITOR</span></h1>
                      <p className="text-slate-400">Công cụ chỉnh sửa ảnh AI thế hệ mới.</p>
                  </div>

                  <div className="space-y-6">
                      {/* AI Studio Button */}
                      <button 
                          onClick={handleLinkGeminiKey}
                          className="w-full py-4 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl shadow-lg flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02]"
                      >
                           <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21.6 10.8H13.2V2.4C13.2 1.07452 12.1255 0 10.8 0C9.47452 0 8.4 1.07452 8.4 2.4V10.8H2.4C1.07452 10.8 0 11.8745 0 13.2C0 14.5255 1.07452 15.6 2.4 15.6H8.4V21.6C8.4 22.9255 9.47452 24 10.8 24C12.1255 24 13.2 22.9255 13.2 21.6V15.6H21.6C22.9255 15.6 24 14.5255 24 13.2C24 11.8745 22.9255 10.8 21.6 10.8Z" fill="#1E88E5"/><path d="M16.5 6.5L13.5 10.5H19.5L16.5 6.5Z" fill="#E53935"/></svg>
                           Kết nối Google AI Studio
                      </button>

                      <div className="relative flex items-center justify-center">
                          <div className="h-[1px] bg-slate-700 w-full absolute"></div>
                          <span className="bg-slate-900 px-3 text-xs text-slate-500 relative z-10 uppercase font-bold">Hoặc nhập thủ công</span>
                      </div>

                      <form onSubmit={handleManualKeySubmit} className="space-y-4">
                          <div className="relative">
                              <input 
                                  type="password" 
                                  value={apiKey}
                                  onChange={handleKeyInputChange}
                                  placeholder="Dán Gemini API Key của bạn vào đây..."
                                  className={`w-full bg-slate-950 border rounded-xl px-4 py-4 text-white focus:outline-none transition-all placeholder-slate-600
                                      ${keyStatus === 'valid' ? 'border-green-500 ring-1 ring-green-500' : 
                                        keyStatus === 'invalid' ? 'border-red-500 ring-1 ring-red-500' : 
                                        'border-slate-700 focus:border-orange-500 focus:ring-1 focus:ring-orange-500'}
                                  `}
                              />
                              <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                                  {getKeyStatusIcon()}
                              </div>
                          </div>
                          {keyStatus === 'invalid' && <p className="text-xs text-red-500 ml-1">Key không hợp lệ hoặc không có quyền truy cập Gemini.</p>}
                          {keyStatus === 'valid' && <p className="text-xs text-green-500 ml-1">Key hợp lệ! Sẵn sàng sử dụng.</p>}
                          
                          <button 
                              type="submit"
                              disabled={keyStatus !== 'valid'}
                              className={`w-full py-4 rounded-xl font-bold text-white transition-all
                                  ${keyStatus === 'valid' ? 'bg-gradient-to-r from-orange-600 to-red-600 shadow-orange-900/30 shadow-lg hover:from-orange-500 hover:to-red-500' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}
                              `}
                          >
                              Bắt đầu
                          </button>
                      </form>
                  </div>
                  
                  <div className="mt-8 text-center">
                       <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-xs text-orange-500 hover:text-orange-400 underline decoration-dotted">
                           Chưa có API Key? Lấy tại đây
                       </a>
                  </div>
              </div>
          </div>
      );
  }

  // --- RENDER: MAIN APP ---
  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 selection:bg-orange-500/30">
      
      <PresetConfigModal 
        preset={selectedPreset} 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onGenerate={handleModalGenerate} 
      />

      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            {/* Logo Section */}
            <div className="flex items-center gap-3 group relative cursor-pointer">
              <div className="bg-gradient-to-br from-orange-500 to-red-600 p-2.5 rounded-lg shadow-lg shadow-orange-900/20">
                <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M20 14H18V12H16V10H14V8H10V6H8V4H2V12H4V14H6V16H8V18H10V20H18V18H20V14ZM10 10H12V12H10V10Z" /></svg>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold text-white tracking-tight">DINO AI <span className="text-orange-500">Magic Editor</span></h1>
                <p className="text-xs text-slate-400 font-medium">Copyright by Nguyễn Quốc Hưng</p>
              </div>
              <div className="absolute top-full left-4 mt-2 w-max px-4 py-2 bg-white text-slate-900 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 font-bold text-sm border border-orange-200 transform translate-y-2 group-hover:translate-y-0">
                 Contact for WORK: <span className="text-orange-600">0914286003</span>
              </div>
            </div>
            
            {/* Actions Section */}
            <div className="flex items-center gap-3">
               
               {/* --- API KEY INPUT (TOP RIGHT BOX) --- */}
               <div className="relative group hidden sm:block">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                     <svg className={`w-4 h-4 ${keyStatus === 'valid' ? 'text-green-500' : 'text-slate-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                     </svg>
                  </div>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={handleKeyInputChange}
                    placeholder="Nhập API Key..."
                    className={`bg-slate-950 border text-slate-200 text-xs rounded-lg pl-9 pr-8 py-2 w-48 focus:w-64 transition-all outline-none placeholder-slate-600
                        ${keyStatus === 'valid' ? 'border-green-500/50 focus:border-green-500' :
                          keyStatus === 'invalid' ? 'border-red-500/50 focus:border-red-500' :
                          'border-slate-700 focus:border-orange-500'
                        }
                    `}
                    title="Nhập Gemini API Key của bạn để sử dụng"
                  />
                  <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
                     {getKeyStatusIcon()}
                  </div>
               </div>

               <button 
                onClick={handleLogout}
                className="text-xs font-medium text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded border border-slate-700 hover:bg-slate-800"
                title="Đăng xuất / Xóa Key"
              >
                Thoát
              </button>

               <button 
                onClick={handleReset}
                className="text-sm font-medium text-slate-400 hover:text-white transition-colors px-3 py-1 rounded hover:bg-slate-800"
              >
                Làm mới
              </button>
            </div>
          </div>
          
          {/* Mobile Only Input */}
          <div className="sm:hidden w-full relative">
               <input
                    type="password"
                    value={apiKey}
                    onChange={handleKeyInputChange}
                    placeholder="Paste Gemini API Key here..."
                    className={`w-full bg-slate-950 border text-slate-200 text-xs rounded-lg px-3 py-2 pr-8 outline-none 
                        ${keyStatus === 'valid' ? 'border-green-500' : keyStatus === 'invalid' ? 'border-red-500' : 'border-slate-700 focus:border-orange-500'}
                    `}
                  />
                  <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
                     {getKeyStatusIcon()}
                  </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`max-w-7xl mx-auto px-4 py-8 ${activeTab === 'workflow' ? 'h-[calc(100vh-200px)]' : ''}`}>
        
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 border-b border-slate-800 overflow-x-auto pb-1 custom-scrollbar">
          <button onClick={() => setActiveTab('standard')} className={`px-4 lg:px-6 py-3 text-sm font-bold tracking-wide transition-all border-b-2 whitespace-nowrap ${activeTab === 'standard' ? 'border-orange-500 text-orange-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>🛠️ CƠ BẢN</button>
          <button onClick={() => setActiveTab('magic_bg')} className={`px-4 lg:px-6 py-3 text-sm font-bold tracking-wide transition-all border-b-2 whitespace-nowrap ${activeTab === 'magic_bg' ? 'border-orange-500 text-orange-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>✨ MAGIC BACKGROUND</button>
          <button onClick={() => setActiveTab('magic_brush')} className={`px-4 lg:px-6 py-3 text-sm font-bold tracking-wide transition-all border-b-2 whitespace-nowrap ${activeTab === 'magic_brush' ? 'border-orange-500 text-orange-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>🖌️ MAGIC BRUSH</button>
          <button onClick={() => setActiveTab('magic_concept')} className={`px-4 lg:px-6 py-3 text-sm font-bold tracking-wide transition-all border-b-2 whitespace-nowrap ${activeTab === 'magic_concept' ? 'border-orange-500 text-orange-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>🎭 SAO CHÉP CONCEPT</button>
          <button onClick={() => setActiveTab('dark_room')} className={`px-4 lg:px-6 py-3 text-sm font-bold tracking-wide transition-all border-b-2 whitespace-nowrap ${activeTab === 'dark_room' ? 'border-orange-500 text-orange-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>🎞️ DARK ROOM</button>
          <button onClick={() => setActiveTab('upscale')} className={`px-4 lg:px-6 py-3 text-sm font-bold tracking-wide transition-all border-b-2 whitespace-nowrap ${activeTab === 'upscale' ? 'border-orange-500 text-orange-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>🔍 UPSCALE</button>
           <button onClick={() => setActiveTab('workflow')} className={`px-4 lg:px-6 py-3 text-sm font-bold tracking-wide transition-all border-b-2 whitespace-nowrap ${activeTab === 'workflow' ? 'border-orange-500 text-orange-500' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>🕸️ WORKFLOW (NODE)</button>
        </div>

        {/* RENDER CONTENT BASED ON TAB */}
        {activeTab === 'workflow' ? (
          <div className="w-full h-full rounded-xl border border-slate-700 overflow-hidden shadow-2xl">
             <WorkflowEditor apiKey={getEffectiveKey()} globalSettings={outputSettings} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full min-h-[800px]">
            
            {/* LEFT SIDEBAR */}
            <div className="lg:col-span-4 flex flex-col gap-6 h-full lg:overflow-y-auto pr-2 custom-scrollbar pb-20">
              
              {/* GLOBAL SETTINGS (Hide in Upscale mode as it enforces its own) */}
              {activeTab !== 'upscale' && (
                  <section>
                    <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <span className="bg-slate-800 w-5 h-5 rounded-full inline-flex items-center justify-center text-xs text-orange-500">⚙️</span>
                      Cấu hình đầu ra
                    </h2>
                    <OutputSettingsPanel settings={outputSettings} setSettings={setOutputSettings} disabled={mode === EditorMode.PROCESSING} />
                  </section>
              )}

              {/* --- STANDARD MODE SIDEBAR --- */}
              {activeTab === 'standard' && (
                <>
                  <section>
                    <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <span className="bg-slate-800 w-5 h-5 rounded-full inline-flex items-center justify-center text-xs text-orange-500">1</span>
                      Ảnh gốc (Max 4)
                    </h2>
                    <ImageUploader images={images} setImages={setImages} maxImages={4} />
                  </section>

                  <section className="flex-grow flex flex-col">
                    <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <span className="bg-slate-800 w-5 h-5 rounded-full inline-flex items-center justify-center text-xs text-orange-500">2</span>
                      Mô tả / Prompt
                    </h2>
                    <div className="relative flex-grow">
                      <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Nhập yêu cầu chỉnh sửa..."
                        className="w-full h-32 bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none text-sm transition-all"
                        disabled={mode === EditorMode.PROCESSING}
                      />
                      <button
                        onClick={() => handleGenerate()}
                        disabled={mode === EditorMode.PROCESSING || !prompt.trim() || images.length === 0}
                        className={`absolute bottom-3 right-3 px-4 py-2 rounded-lg font-medium text-sm shadow-lg flex items-center gap-2 transition-all ${mode === EditorMode.PROCESSING || !prompt.trim() || images.length === 0 ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-orange-500 hover:bg-orange-400 text-slate-900 hover:scale-105 active:scale-95'}`}
                      >
                        {mode === EditorMode.PROCESSING ? 'Đang xử lý...' : 'Thực hiện'}
                      </button>
                    </div>
                  </section>

                  <section>
                    <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <span className="bg-slate-800 w-5 h-5 rounded-full inline-flex items-center justify-center text-xs text-orange-500">3</span>
                      Công cụ nhanh
                    </h2>
                    <PresetButtons onSelect={handlePresetClick} disabled={mode === EditorMode.PROCESSING} />
                  </section>
                </>
              )}

              {/* --- MAGIC BACKGROUND --- */}
              {activeTab === 'magic_bg' && (
                <>
                  <div className="bg-slate-800/50 border border-orange-500/30 p-4 rounded-xl">
                    <p className="text-orange-400 text-sm font-bold mb-1">✨ Chế độ Ghép ảnh Cao Cấp</p>
                    <p className="text-xs text-slate-400">Tự động phân tích ảnh nền và tái tạo lại không gian để chủ thể khớp hoàn hảo với ánh sáng (Quy trình 2 bước).</p>
                  </div>
                  <section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">1. Chủ thể</h2><ImageUploader images={images} setImages={setImages} maxImages={4} /></section>
                  <section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">2. Phông nền (Tham chiếu)</h2><ImageUploader images={bgImages} setImages={setBgImages} maxImages={1} /></section>
                  <section className="mt-4">
                    <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ghi chú thêm (VD: Ánh sáng ấm, hướng nhìn...)" className="w-full h-20 bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm mb-4 text-white" />
                    <button onClick={handleMagicMerge} disabled={mode === EditorMode.PROCESSING || images.length === 0 || bgImages.length === 0} className="w-full py-4 rounded-xl font-bold text-lg shadow-xl bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white">{mode === EditorMode.PROCESSING ? 'Đang phân tích & ghép...' : 'PHÂN TÍCH & GHÉP NỀN'}</button>
                  </section>
                </>
              )}

              {/* --- MAGIC BRUSH --- */}
              {activeTab === 'magic_brush' && (
                <>
                  <div className="bg-slate-800/50 border border-orange-500/30 p-4 rounded-xl"><p className="text-orange-400 text-sm font-bold mb-1">🖌️ Magic Brush</p><p className="text-xs text-slate-400">Bôi vùng ảnh để chỉnh sửa cục bộ.</p></div>
                  <section><ImageUploader images={brushImages} setImages={setBrushImages} maxImages={4} /></section>
                  {brushImages.length > 0 && (<section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Vẽ vùng chọn</h2><MagicBrushTool ref={magicBrushRef} image={brushImages[0]} /></section>)}
                  <section className="mt-2">
                    <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Mô tả thay đổi..." className="w-full h-24 bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm mb-4 text-white" />
                    <button onClick={handleMagicBrushEdit} disabled={mode === EditorMode.PROCESSING || brushImages.length === 0} className="w-full py-4 rounded-xl font-bold text-lg shadow-xl bg-gradient-to-r from-orange-500 to-red-500 text-white">{mode === EditorMode.PROCESSING ? 'Đang xử lý...' : 'THỰC HIỆN EDIT'}</button>
                  </section>
                </>
              )}

              {/* --- MAGIC CONCEPT --- */}
              {activeTab === 'magic_concept' && (
                <>
                  <div className="bg-slate-800/50 border border-orange-500/30 p-4 rounded-xl"><p className="text-orange-400 text-sm font-bold mb-1">🎭 Sao chép Concept (Advanced)</p><p className="text-xs text-slate-400">Kết hợp: <b>Khuôn mặt (Ảnh 1)</b> + <b>Phong cách (Ảnh 2)</b>. <br/>Đảm bảo giữ nguyên nhận diện khuôn mặt.</p></div>
                  <section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">1. Ảnh Khuôn mặt</h2><ImageUploader images={conceptFaceImages} setImages={setConceptFaceImages} maxImages={1} /></section>
                  <section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">2. Ảnh Concept (Style)</h2><ImageUploader images={conceptStyleImages} setImages={setConceptStyleImages} maxImages={1} /></section>
                  <section className="mt-4">
                    <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Yêu cầu thêm (VD: Cười tươi, nhìn thẳng)..." className="w-full h-20 bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm mb-4 text-white" />
                    <button onClick={handleMagicConceptSwap} disabled={mode === EditorMode.PROCESSING || conceptFaceImages.length === 0 || conceptStyleImages.length === 0} className="w-full py-4 rounded-xl font-bold text-lg shadow-xl bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white">{mode === EditorMode.PROCESSING ? 'Đang xử lý...' : 'TẠO ẢNH MỚI'}</button>
                  </section>
                </>
              )}

              {/* --- DARK ROOM --- */}
              {activeTab === 'dark_room' && (
                <>
                  <div className="bg-slate-800/50 border border-orange-500/30 p-4 rounded-xl mb-2"><p className="text-orange-400 text-sm font-bold mb-1">🎞️ Dark Room & Color Match</p><p className="text-xs text-slate-400">Chỉnh màu chuyên nghiệp hoặc đồng nhất màu từ ảnh mẫu.</p></div>
                  <div className="flex bg-slate-800 p-1 rounded-lg mb-4">
                    <button onClick={() => setDarkRoomMode('filter')} className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${darkRoomMode === 'filter' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>Bộ lọc có sẵn</button>
                    <button onClick={() => setDarkRoomMode('match')} className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${darkRoomMode === 'match' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>Auto Style Match</button>
                  </div>
                  <section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">{darkRoomMode === 'filter' ? '1. Ảnh gốc (Cần chỉnh)' : '1. Ảnh gốc (Target)'}</h2><ImageUploader images={darkRoomImages} setImages={setDarkRoomImages} maxImages={1} /></section>
                  {darkRoomMode === 'filter' && (<section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">2. Chọn Filter</h2><FilterGrid selectedId={selectedFilter?.id || null} onSelect={setSelectedFilter} disabled={mode === EditorMode.PROCESSING} /></section>)}
                  {darkRoomMode === 'match' && (<section><div className="bg-orange-900/20 border border-orange-500/20 p-3 rounded-lg mb-3"><p className="text-[10px] text-orange-200">ℹ️ <b>Tính năng mới:</b> Kéo thả ảnh mẫu vào ô dưới đây. AI sẽ phân tích màu sắc và áp dụng sang ảnh gốc.</p></div><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">2. Ảnh mẫu (Reference Style)</h2><ImageUploader images={styleRefImages} setImages={setStyleRefImages} maxImages={1} /></section>)}
                  <section className="mt-2">
                    <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Điều chỉnh thêm..." className="w-full h-20 bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm mb-4 text-white" />
                    <button onClick={handleDarkRoomGen} disabled={mode === EditorMode.PROCESSING || darkRoomImages.length === 0 || (darkRoomMode === 'filter' && !selectedFilter) || (darkRoomMode === 'match' && styleRefImages.length === 0)} className="w-full py-4 rounded-xl font-bold text-lg shadow-xl bg-gradient-to-r from-orange-500 to-red-500 text-white">{mode === EditorMode.PROCESSING ? 'Đang xử lý...' : (darkRoomMode === 'filter' ? 'ÁP DỤNG MÀU' : 'ĐỒNG NHẤT MÀU')}</button>
                  </section>
                </>
              )}
              
              {/* --- UPSCALE MODE --- */}
              {activeTab === 'upscale' && (
                 <>
                    <div className="bg-purple-900/30 border border-purple-500/30 p-4 rounded-xl mb-4"><p className="text-purple-400 text-sm font-bold mb-1">🔍 AI Image Upscale</p><p className="text-xs text-slate-400">Làm nét và tăng độ phân giải ảnh lên 2K/4K sử dụng model <b>Gemini Pro</b>.</p></div>
                    <section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">1. Ảnh cần làm nét</h2><ImageUploader images={upscaleImages} setImages={setUpscaleImages} maxImages={4} /></section>
                    <section><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">2. Độ phân giải đích</h2><div className="flex bg-slate-800 p-1 rounded-lg"><button onClick={() => setUpscaleRes('2K')} className={`flex-1 py-3 text-sm font-bold rounded-md transition-all ${upscaleRes === '2K' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>2K (2048px)</button><button onClick={() => setUpscaleRes('4K')} className={`flex-1 py-3 text-sm font-bold rounded-md transition-all ${upscaleRes === '4K' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>4K (4096px)</button></div></section>
                    <section className="mt-4">
                        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ghi chú thêm..." className="w-full h-20 bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm mb-4 text-white" />
                        <button onClick={handleUpscale} disabled={mode === EditorMode.PROCESSING || upscaleImages.length === 0} className="w-full py-4 rounded-xl font-bold text-lg shadow-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white">{mode === EditorMode.PROCESSING ? 'Đang xử lý...' : `UPSCALE LÊN ${upscaleRes}`}</button>
                    </section>
                 </>
              )}

            </div>

            {/* Right Content: Result Display */}
            <div className="lg:col-span-8 h-full flex flex-col">
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2 lg:hidden">Kết quả</h2>
              <div className="relative flex-grow h-full">
                <GeneratedDisplay imageUrl={generatedImage} mode={mode} errorMsg={errorMsg} />
                {mode === EditorMode.PROCESSING && (
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pt-16 z-20 text-center pointer-events-none w-full px-4"><p className="text-slate-300 text-sm animate-pulse">{loadingText}</p></div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;