import React, { useState } from 'react';
import { PresetPrompt } from '../types';

interface PresetButtonsProps {
  onSelect: (preset: PresetPrompt) => void;
  disabled: boolean;
}

const PresetButtons: React.FC<PresetButtonsProps> = ({ onSelect, disabled }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  
  const categories = [
    { id: 'tool', label: 'Công cụ', icon: '🛠️' },
    { id: 'style', label: 'Phong cách', icon: '🎨' },
    { id: 'concept', label: 'Biến hình', icon: '🧬' },
    { id: 'portrait', label: 'Chân dung', icon: '👤' },
    { id: 'env', label: 'Môi trường', icon: '🏙️' },
    { id: 'creative', label: 'Sáng tạo', icon: '🧩' },
  ];

  const presets: PresetPrompt[] = [
    // --- 1. STYLE TRANSFORM ---
    {
      id: 'anime_ghibli',
      category: 'style',
      label: 'Ghibli Studio',
      template: 'Transform this image into Studio Ghibli anime style. Vibrant colors, grassy meadows, fluffy clouds, whimsical atmosphere, high detail hand-drawn look.',
      description: 'Phong cách hoạt hình Ghibli thơ mộng.',
      icon: <span className="text-xl">🍃</span>
    },
    {
      id: 'anime_shonen',
      category: 'style',
      label: 'Anime Shonen',
      template: 'Transform into Shonen anime style. Bold lines, dramatic lighting, action-oriented composition, intense expressions, cel-shaded.',
      description: 'Phong cách anime hành động mạnh mẽ.',
      icon: <span className="text-xl">⚔️</span>
    },
    {
      id: 'manga',
      category: 'style',
      label: 'Manga & Comic',
      template: 'Convert to Manga style. Black and white, screentones, ink lines, comic book shading, high contrast.',
      description: 'Truyện tranh đen trắng, halftone.',
      icon: <span className="text-xl">📖</span>
    },
    {
      id: 'watercolor',
      category: 'style',
      label: 'Tranh màu nước',
      template: 'Convert to Watercolor painting. Soft blends, paper texture, artistic strokes, dreamy look, pastel colors.',
      description: 'Loang màu, texture giấy nghệ thuật.',
      icon: <span className="text-xl">🖌️</span>
    },
    {
      id: 'oil_painting',
      category: 'style',
      label: 'Tranh sơn dầu',
      template: 'Convert to Classic Oil Painting style. Impasto brush strokes, rich colors, canvas texture, reminiscent of Van Gogh or Monet.',
      description: 'Cổ điển, nét cọ dày.',
      icon: <span className="text-xl">🖼️</span>
    },
    {
      id: 'cyberpunk',
      category: 'style',
      label: 'Cyberpunk Neon',
      template: 'Apply Cyberpunk aesthetic. Neon lights, futuristic city background, high contrast, pink and blue hues, chromatic aberration.',
      description: 'Đèn neon, tương lai, công nghệ cao.',
      icon: <span className="text-xl">🌃</span>
    },
    {
        id: 'glitch_art',
        category: 'style',
        label: 'Glitch & Hologram',
        template: 'Apply Glitch art style. Digital distortion, RGB shift, scanlines, holographic effect, datamoshing aesthetic.',
        description: 'Hiệu ứng lỗi kỹ thuật số, hologram.',
        icon: <span className="text-xl">📺</span>
    },
    {
      id: 'pixel_art',
      category: 'style',
      label: 'Pixel Art 8-bit',
      template: 'Convert to 8-bit Pixel Art. Retro game style, limited color palette, blocky details, dithering.',
      description: 'Phong cách game retro 8-bit.',
      icon: <span className="text-xl">👾</span>
    },
    {
      id: '3d_pixar',
      category: 'style',
      label: '3D Pixar Style',
      template: 'Convert to 3D Pixar animation style. Soft lighting, cute proportions, high fidelity rendering, subsurface scattering on skin.',
      description: 'Hoạt hình 3D bóng bẩy.',
      icon: <span className="text-xl">🧸</span>
    },
    {
      id: 'sketch',
      category: 'style',
      label: 'Phác thảo chì',
      template: 'Convert to Pencil Sketch. Graphite texture, rough lines, shading, artistic drawing on white paper.',
      description: 'Tranh vẽ chì, than củi.',
      icon: <span className="text-xl">✏️</span>
    },
    {
      id: 'fantasy',
      category: 'style',
      label: 'Fantasy Art',
      template: 'Transform into Fantasy Novel Illustration. Epic lighting, magical atmosphere, detailed background, digital art style.',
      description: 'Phong cách bìa tiểu thuyết huyền ảo.',
      icon: <span className="text-xl">🐉</span>
    },
    {
      id: 'color_grade',
      category: 'style',
      label: 'Color Grading',
      template: 'Apply artistic color grading: {{theme}}. Cinematic tones, mood enhancement. Keep the subject natural.',
      description: 'Đổi tông màu nghệ thuật.',
      fields: [{ key: 'theme', label: 'Tông màu', placeholder: 'Vintage, Cyberpunk, Pastel...' }],
      icon: <span className="text-xl">🎨</span>
    },

    // --- 2. CONCEPT TRANSFORM ---
    {
      id: 'game_char',
      category: 'concept',
      label: 'Nhân vật Game',
      template: 'Transform subject into a {{game}} style character. Fantasy armor/clothing, epic pose, glowing effects.',
      description: 'Genshin, LOL, Fortnite style...',
      fields: [{ key: 'game', label: 'Tên Game/Style', placeholder: 'Genshin Impact, Cyberpunk...' }],
      icon: <span className="text-xl">🎮</span>
    },
    {
      id: 'lego',
      category: 'concept',
      label: 'Lego/Funko',
      template: 'Turn the subject into a Lego minifigure (or Funko Pop style). Plastic texture, blocky environment, toy photography look.',
      description: 'Biến thành đồ chơi lắp ráp.',
      icon: <span className="text-xl">🧱</span>
    },
    {
      id: 'statue',
      category: 'concept',
      label: 'Tượng điêu khắc',
      template: 'Turn the subject into a marble sculpture. Classical statue style, stone texture, museum lighting.',
      description: 'Tượng đá, thạch cao.',
      icon: <span className="text-xl">🗿</span>
    },
    {
      id: 'doll',
      category: 'concept',
      label: 'Búp bê BJD',
      template: 'Turn the subject into a cute Ball Jointed Doll (BJD). Porcelain skin, large eyes, joints visible, dreamy soft focus.',
      description: 'Búp bê sứ mắt to.',
      icon: <span className="text-xl">🎎</span>
    },
    {
      id: 'steampunk',
      category: 'concept',
      label: 'Steampunk',
      template: 'Apply Steampunk concept. Brass gears, victorian clothing, steam powered machinery, goggles, sepia tones.',
      description: 'Máy hơi nước, bánh răng đồng.',
      icon: <span className="text-xl">⚙️</span>
    },
    {
      id: 'movie_poster',
      category: 'concept',
      label: 'Poster Phim',
      template: 'Turn this image into a Blockbuster Movie Poster. Cinematic lighting, dramatic text overlay, hollywood style.',
      description: 'Phong cách poster điện ảnh.',
      icon: <span className="text-xl">🎬</span>
    },

    // --- 3. PORTRAIT ---
    {
      id: 'beautify',
      category: 'portrait',
      label: 'Làm đẹp AI',
      template: 'Apply professional beauty retouching: smooth skin texture, remove blemishes, brighten skin tone, natural face slimming, enhance eyes. Keep it looking natural.',
      description: 'Mịn da, đẹp tự nhiên.',
      icon: <span className="text-xl">✨</span>
    },
    {
      id: 'gender_swap',
      category: 'portrait',
      label: 'Chuyển giới tính',
      template: 'Swap gender to {{gender}}. Keep the identity recognizable but change facial features, hair, and clothing structure to match.',
      description: 'Nam -> Nữ hoặc ngược lại.',
      fields: [{ key: 'gender', label: 'Giới tính mong muốn', placeholder: 'Nam, Nữ' }],
      icon: <span className="text-xl">⚧️</span>
    },
    {
      id: 'age_change',
      category: 'portrait',
      label: 'Đổi độ tuổi',
      template: 'Change the person\'s age to {{age}}. Apply realistic aging or rejuvenating effects to skin, hair and features.',
      description: 'Trẻ hóa, già đi, em bé.',
      fields: [{ key: 'age', label: 'Độ tuổi', placeholder: 'Trẻ em 5 tuổi, Già 80 tuổi...' }],
      icon: <span className="text-xl">⏳</span>
    },
    {
      id: 'cosplay',
      category: 'portrait',
      label: 'Cosplay AI',
      template: 'Transform person into a cosplay of {{character}}. High quality costume, wig, makeup, character accurate. Maintain facial identity.',
      description: 'Hóa thân thành nhân vật.',
      fields: [{ key: 'character', label: 'Tên nhân vật', placeholder: 'Spider-Man, Sailor Moon...' }],
      icon: <span className="text-xl">🦸</span>
    },
    {
      id: 'hair_style',
      category: 'portrait',
      label: 'Đổi kiểu tóc',
      template: 'Change hair to: {{style}}. Color: {{color}}. Keep face unchanged. Realistic hair rendering.',
      description: 'Thay đổi kiểu và màu tóc.',
      fields: [
        { key: 'style', label: 'Kiểu tóc', placeholder: 'Xoăn sóng, ngắn, undercut...' },
        { key: 'color', label: 'Màu tóc', placeholder: 'Vàng, đỏ, bạch kim...' }
      ],
      icon: <span className="text-xl">💇</span>
    },
    {
      id: 'makeup',
      category: 'portrait',
      label: 'AI Makeup',
      template: 'Apply {{style}} makeup style. Lipstick, eyeshadow, contouring, eyelashes. Professional artist quality.',
      description: 'Trang điểm, cosplay, halloween.',
      fields: [{ key: 'style', label: 'Phong cách', placeholder: 'Tự nhiên, Gothic, Halloween...' }],
      icon: <span className="text-xl">💄</span>
    },
    {
      id: 'expression',
      category: 'portrait',
      label: 'Đổi biểu cảm',
      template: 'Change facial expression to {{expression}}. Keep identity, natural transition.',
      description: 'Cười, ngạc nhiên, buồn...',
      fields: [{ key: 'expression', label: 'Biểu cảm', placeholder: 'Cười tươi, Ngạc nhiên, Tức giận...' }],
      icon: <span className="text-xl">😊</span>
    },
    {
      id: 'face_fusion',
      category: 'portrait',
      label: 'Ghép mặt (Fusion)',
      template: 'Fuse the facial features of the people in the provided images to create a new person (child/sibling simulation). Balanced blend.',
      description: 'Lai tạo khuôn mặt từ 2 ảnh.',
      icon: <span className="text-xl">🧬</span>
    },

    // --- 4. ENVIRONMENT ---
    {
      id: 'weather',
      category: 'env',
      label: 'Thời tiết',
      template: 'Change the weather to {{weather}}. Adjust lighting, sky, and atmosphere (rain, snow, fog, sun).',
      description: 'Nắng, mưa, tuyết, sương mù.',
      fields: [{ key: 'weather', label: 'Thời tiết', placeholder: 'Mưa rào, Tuyết rơi, Nắng gắt...' }],
      icon: <span className="text-xl">🌦️</span>
    },
    {
      id: 'time_shift',
      category: 'env',
      label: 'Thời gian',
      template: 'Change time of day to {{time}}. Adjust shadows, color temperature (Golden hour, Midnight neon, Noon).',
      description: 'Sáng, chiều, tối, đêm.',
      fields: [{ key: 'time', label: 'Thời điểm', placeholder: 'Hoàng hôn, Đêm trăng, Ban trưa...' }],
      icon: <span className="text-xl">🕰️</span>
    },
    {
      id: 'lighting',
      category: 'env',
      label: 'Hiệu ứng sáng',
      template: 'Add {{effect}} lighting effects. Bokeh, sparkles, light leaks, cinematic atmosphere, lens flare.',
      description: 'Bokeh, lấp lánh, tia sáng.',
      fields: [{ key: 'effect', label: 'Hiệu ứng', placeholder: 'Bokeh vàng, Tia nắng, Lấp lánh...' }],
      icon: <span className="text-xl">💡</span>
    },
    {
      id: 'season',
      category: 'env',
      label: 'Mùa trong năm',
      template: 'Change the season to {{season}}. Alter foliage, environment colors (Autumn leaves, Winter snow, Spring flowers).',
      description: 'Xuân, Hạ, Thu, Đông.',
      fields: [{ key: 'season', label: 'Mùa', placeholder: 'Mùa thu lá đỏ, Mùa đông tuyết...' }],
      icon: <span className="text-xl">🍁</span>
    },
    {
      id: 'bg_change',
      category: 'env',
      label: 'Đổi background',
      template: 'Change the background to {{bg}}. Keep subject isolated. Realistic lighting match.',
      description: 'Thay đổi địa điểm chụp.',
      fields: [{ key: 'bg', label: 'Địa điểm mới', placeholder: 'Bãi biển, Paris, Vũ trụ...' }],
      icon: <span className="text-xl">🏞️</span>
    },
    
    // --- 5. CREATIVE ---
    {
      id: 'double_exposure',
      category: 'creative',
      label: 'Double Exposure',
      template: 'Create a Double Exposure art piece combining the subject with {{element}}. Artistic blending, silhouette effect, dreamy overlay.',
      description: 'Chồng ảnh nghệ thuật.',
      fields: [{ key: 'element', label: 'Kết hợp với', placeholder: 'Rừng cây, Thành phố, Vũ trụ...' }],
      icon: <span className="text-xl">🌗</span>
    },
    {
      id: 'sticker',
      category: 'creative',
      label: 'Tạo Sticker',
      template: 'Turn subject into a Die-cut Sticker. Bold white border, flat vector style, isolated on plain background.',
      description: 'Sticker PNG viền trắng.',
      icon: <span className="text-xl">🏷️</span>
    },
    {
      id: 'tattoo',
      category: 'creative',
      label: 'Thử hình xăm',
      template: 'Add a {{style}} tattoo to the subject\'s visible skin area. Realistic ink blending on skin.',
      description: 'Thêm hình xăm lên người.',
      fields: [{ key: 'style', label: 'Hình xăm', placeholder: 'Rồng, Hoa hồng, Minimalist...' }],
      icon: <span className="text-xl">🐉</span>
    },
    {
      id: 'pattern',
      category: 'creative',
      label: 'Tạo Texture',
      template: 'Generate a seamless texture pattern based on this image style. {{material}} material.',
      description: 'Biến ảnh thành họa tiết vải/giấy.',
      fields: [{ key: 'material', label: 'Chất liệu', placeholder: 'Vải lụa, Giấy gói, Kim loại...' }],
      icon: <span className="text-xl">💠</span>
    },
    {
      id: 'timeline_age',
      category: 'creative',
      label: 'Timeline 3 Tuổi',
      template: 'Create a horizontal 3-panel collage showing the same subject at three ages: Child, Current Age, and Elderly. Consistent facial features.',
      description: 'Bé -> Hiện tại -> Già.',
      icon: <span className="text-xl">👶</span>
    },
    {
      id: 'timeline_mood',
      category: 'creative',
      label: 'Timeline Cảm xúc',
      template: 'Create a horizontal 3-panel collage showing the subject with 3 emotions: Sad, Neutral, and Happy. Consistent styling.',
      description: 'Buồn -> Bình thường -> Vui.',
      icon: <span className="text-xl">🎭</span>
    },
    {
      id: 'glow_up',
      category: 'creative',
      label: 'Before/After Glow-up',
      template: 'Create a split-screen comparison. Left side: Original. Right side: "Glow Up" version with enhanced features, better styling, confidence, and lighting.',
      description: 'So sánh trước/sau lột xác.',
      icon: <span className="text-xl">✨</span>
    },
    {
      id: 'grid_styles',
      category: 'creative',
      label: '4 Styles Grid',
      template: 'Create a 2x2 grid image showing the subject in 4 distinct artistic styles (e.g. Sketch, Watercolor, 3D Render, Pop Art).',
      description: '1 ảnh -> 4 phong cách.',
      icon: <span className="text-xl">🪟</span>
    },
    {
      id: '3d_model',
      category: 'creative',
      label: 'Mô hình 3D',
      template: 'Show this subject as a 3D Clay render or Mesh wireframe model. Studio lighting.',
      description: 'Dạng đất sét hoặc lưới 3D.',
      icon: <span className="text-xl">🧊</span>
    },

    // --- 6. TOOLS (Existing & Useful) ---
    {
      id: 'restore',
      category: 'tool',
      label: 'Phục hồi & Tạo màu',
      template: 'Restore this old photo to the highest quality. Remove tears, scratches, creases, and dust. Colorize the image with natural, realistic colors. Restore skin texture, refine facial details, and fix blurriness. Reconstruct damaged areas and enhance lighting to create the most beautiful version possible.',
      description: 'Xóa vết rách, tạo màu, phục hồi da, tái tạo HD.',
      icon: <span className="text-xl">🚑</span>
    },
    {
      id: 'remove_bg',
      category: 'tool',
      label: 'Tách nền trắng',
      template: 'Remove background, replace with solid white. Clean edges.',
      description: 'Ảnh nền trắng.',
      icon: <span className="text-xl">✂️</span>
    },
    {
      id: 'id_photo',
      category: 'tool',
      label: 'Ảnh thẻ',
      template: 'Professional ID photo. Background color: {{bg_color}}. Formal shirt, even lighting, face straight.',
      description: 'Ảnh thẻ tùy chọn phông nền.',
      fields: [{ key: 'bg_color', label: 'Màu nền', placeholder: 'Xanh dương, Trắng, Xám...' }],
      icon: <span className="text-xl">📸</span>
    },
    {
      id: 'memorial',
      category: 'tool',
      label: 'Ảnh thờ (Tự động)',
      template: 'Create a dignified memorial portrait (Ban Tho style). \n1. Subject: Restore face details, make expression serene, dignified, and respectful. \n2. Clothing (Auto-detect): \n   - If Elderly Woman: Wear a formal traditional Velvet Ao Dai (dark purple, maroon, or black) with a classic pearl necklace. \n   - If Elderly Man: Wear a formal Western Black Suit (Vest) with a tie and white shirt. \n3. Background: {{bg_color}} background (formal/solemn style), soft studio lighting.',
      description: 'Tự động thay Áo dài nhung/Ngọc trai (Bà) hoặc Vest (Ông). Tùy chọn nền.',
      fields: [{ key: 'bg_color', label: 'Màu nền', placeholder: 'Xanh đen, Đen, Đỏ thẫm...' }],
      icon: <span className="text-xl">🕯️</span>
    },
    {
      id: 'clothes',
      category: 'tool',
      label: 'Thay trang phục',
      template: 'Change outfit to {{outfit}}. Keep pose and body shape.',
      description: 'Thử quần áo mới.',
      fields: [{ key: 'outfit', label: 'Trang phục', placeholder: 'Vest, Váy cưới...' }],
      icon: <span className="text-xl">👔</span>
    },
     {
      id: 'watermark',
      category: 'tool',
      label: 'Xóa Watermark',
      template: 'Remove all text, watermarks, logos. Restore details.',
      description: 'Xóa chữ/logo trên ảnh.',
      icon: <span className="text-xl">🧼</span>
    },
  ];

  return (
    <div className="w-full space-y-8">
      {categories.map((cat) => (
        <div key={cat.id}>
          <h3 className="text-orange-500 font-bold mb-3 uppercase tracking-wider text-xs flex items-center gap-2">
            <span>{cat.icon}</span> {cat.label}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {presets.filter(p => p.category === cat.id).map((preset) => (
              <div 
                key={preset.id} 
                className="relative group"
                onMouseEnter={() => setHoveredId(preset.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <button
                  onClick={() => onSelect(preset)}
                  disabled={disabled}
                  className={`
                    w-full flex flex-col items-start p-3 rounded-xl border text-left transition-all h-full min-h-[80px]
                    ${disabled 
                      ? 'bg-slate-800/30 border-slate-800 text-slate-600 cursor-not-allowed' 
                      : 'bg-slate-800 border-slate-700 hover:border-orange-400 hover:bg-slate-700/80 text-slate-200'}
                  `}
                >
                  <div className="flex items-center gap-2 mb-1 w-full">
                    <span className={`${disabled ? 'text-slate-600 grayscale' : 'text-orange-500'}`}>
                      {preset.icon}
                    </span>
                    <span className="font-medium text-sm line-clamp-1 flex-1 text-orange-100">{preset.label}</span>
                  </div>
                  <span className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{preset.description}</span>
                </button>

                {/* Tooltip */}
                {hoveredId === preset.id && (
                  <div className="absolute z-20 left-0 -top-2 transform -translate-y-full w-48 bg-black border border-slate-600 p-2 rounded-lg shadow-xl pointer-events-none">
                     <p className="text-xs text-slate-300">{preset.template.length > 100 ? preset.template.substring(0,100) + '...' : preset.template}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default PresetButtons;