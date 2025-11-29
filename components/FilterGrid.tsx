import React from 'react';

export interface FilterOption {
  id: string;
  name: string;
  description: string;
  prompt: string;
  color: string; // CSS color or gradient for the visual dot
  category: string;
}

interface FilterGridProps {
  selectedId: string | null;
  onSelect: (filter: FilterOption) => void;
  disabled: boolean;
}

const filters: FilterOption[] = [
  // --- 1. RETRO / VINTAGE / FILM ---
  {
    id: 'kodak_portra_400',
    name: 'Kodak Portra 400',
    category: 'film',
    prompt: 'Color Grade: Kodak Portra 400 Style. Fine grain, warm skin tones, natural saturation, soft highlights. Analog aesthetic.',
    description: 'Màu da ấm, tương phản thấp.',
    color: '#e3c099'
  },
  {
    id: 'kodak_gold_200',
    name: 'Kodak Gold 200',
    category: 'film',
    prompt: 'Color Grade: Kodak Gold 200 Style. Warm, golden vintage look, nostalgic feeling, slight yellow tint.',
    description: 'Ấm, retro, hơi vàng.',
    color: '#ffd700'
  },
  {
    id: 'kodak_ektar_100',
    name: 'Kodak Ektar 100',
    category: 'film',
    prompt: 'Color Grade: Kodak Ektar 100 Style. High saturation, vivid colors, high sharpness, fine grain.',
    description: 'Màu rực, độ nét cao.',
    color: '#ff4500'
  },
  {
    id: 'fuji_velvia_50',
    name: 'Fujifilm Velvia 50',
    category: 'film',
    prompt: 'Color Grade: Fujifilm Velvia 50. Extremely high saturation, high contrast, vivid landscapes, magenta shadows.',
    description: 'Cực rực, tương phản cao.',
    color: '#8b008b'
  },
  {
    id: 'fuji_pro_400h',
    name: 'Fujifilm Pro 400H',
    category: 'film',
    prompt: 'Color Grade: Fujifilm Pro 400H. Pastel tones, soft cyan highlights, airy and light feeling.',
    description: 'Pastel, nhẹ nhàng, tone xanh.',
    color: '#b0e0e6'
  },
  {
    id: 'cinestill_800t',
    name: 'CineStill 800T',
    category: 'film',
    prompt: 'Color Grade: CineStill 800T. Tungsten balanced, cool blue tones, distinctive red halation around lights.',
    description: 'Màu đêm, hào quang đỏ (halation).',
    color: '#1e90ff'
  },
  {
    id: 'ilford_hp5',
    name: 'Ilford HP5 B&W',
    category: 'film',
    prompt: 'Color Grade: Ilford HP5 Plus Black and White. Medium contrast, visible grain, classic documentary style.',
    description: 'Trắng đen cổ điển.',
    color: '#333'
  },
  {
    id: 'polaroid_instant',
    name: 'Polaroid Instant',
    category: 'film',
    prompt: 'Color Grade: Polaroid Instant Look. Soft focus, faded colors, greenish tint, creamy highlights.',
    description: 'Pastel mềm, hơi hồng/xanh.',
    color: '#f5f5dc'
  },

  // --- 2. CINEMATIC ---
  {
    id: 'orange_teal',
    name: 'Hollywood Teal & Orange',
    category: 'cinematic',
    prompt: 'Color Grade: Blockbuster Teal and Orange. Blue shadows and orange skin tones/highlights. High contrast.',
    description: 'Màu phim bom tấn Mỹ.',
    color: 'linear-gradient(45deg, #008080, #ffa500)'
  },
  {
    id: 'wong_kar_wai',
    name: 'Wong Kar-wai (90s)',
    category: 'cinematic',
    prompt: 'Color Grade: Wong Kar-wai Hong Kong 90s Style. Neon greens and reds, moody, motion blur aesthetic, step printing feel.',
    description: 'Ám xanh/đỏ, tâm trạng.',
    color: '#d2143a'
  },
  {
    id: 'wes_anderson',
    name: 'Wes Anderson',
    category: 'cinematic',
    prompt: 'Color Grade: Wes Anderson Style. Pastel color palette, warm yellow/pink overlay, flat lighting, whimsical.',
    description: 'Pastel, vàng ấm, đối xứng.',
    color: '#ffb6c1'
  },
  {
    id: 'matrix',
    name: 'The Matrix',
    category: 'cinematic',
    prompt: 'Color Grade: The Matrix. Heavy green tint, high contrast, digital noir, sci-fi atmosphere.',
    description: 'Ám xanh lá, kỹ thuật số.',
    color: '#00ff00'
  },
  {
    id: 'dune',
    name: 'Dune (Desert)',
    category: 'cinematic',
    prompt: 'Color Grade: Dune Movie Style. Monochromatic, desaturated warm beige and sand tones, harsh shadows.',
    description: 'Vàng sa mạc, xanh thép.',
    color: '#d2b48c'
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    category: 'cinematic',
    prompt: 'Color Grade: Cyberpunk. Neon pink, purple and blue lighting, deep blacks, futuristic city vibe.',
    description: 'Neon tím-xanh-hồng rực.',
    color: 'linear-gradient(45deg, #ff00ff, #00ffff)'
  },

  // --- 3. TVC / COMMERCIAL ---
  {
    id: 'clean_commercial',
    name: 'Clean Commercial',
    category: 'tvc',
    prompt: 'Color Grade: Clean Commercial Neutral. Bright, clean white balance, natural colors, high clarity.',
    description: 'Sạch, sáng, trung tính.',
    color: '#ffffff'
  },
  {
    id: 'luxury_gold',
    name: 'Luxury Gold & Black',
    category: 'tvc',
    prompt: 'Color Grade: Luxury Gold and Black. Rich blacks, golden highlights, expensive and elegant atmosphere.',
    description: 'Vàng ánh kim + đen sang trọng.',
    color: 'linear-gradient(45deg, #ffd700, #000000)'
  },
  {
    id: 'food_delicious',
    name: 'Food: Warm & Delicious',
    category: 'tvc',
    prompt: 'Color Grade: Food Commercial. Warm, red-yellow saturation boost, appetizing, crispy contrast.',
    description: 'Ấm, kích thích vị giác.',
    color: '#ff6347'
  },
  {
    id: 'beauty_glow',
    name: 'Beauty: Soft Glow',
    category: 'tvc',
    prompt: 'Color Grade: Beauty Commercial. Soft skin glow, bright, pastel pink/white tones, clean and airy.',
    description: 'Mịn da, trắng hồng, sáng.',
    color: '#ffe4e1'
  },

  // --- 4. PHOTOGRAPHY GENRE ---
  {
    id: 'travel_vibrant',
    name: 'Travel Vibrant',
    category: 'photo',
    prompt: 'Color Grade: Travel Photography. Vibrant colors, punchy contrast, blue skies, saturated greens.',
    description: 'Rực rỡ, trong trẻo.',
    color: '#00ced1'
  },
  {
    id: 'japan_pastel',
    name: 'Japan Sakura',
    category: 'photo',
    prompt: 'Color Grade: Japanese Pastel. Overexposed, soft pink and cyan tones, airy, low contrast.',
    description: 'Nhật Bản, hồng pastel, sáng.',
    color: '#ffc0cb'
  },
  {
    id: 'moody_urban',
    name: 'Moody Urban',
    category: 'photo',
    prompt: 'Color Grade: Moody Urban. Desaturated, matte greys, dark shadows, street photography vibe.',
    description: 'Xám lì, tối, đường phố.',
    color: '#708090'
  },
  {
    id: 'nature_forest',
    name: 'Deep Forest',
    category: 'photo',
    prompt: 'Color Grade: Moody Nature. Deep greens, brownish earth tones, atmospheric, slightly dark.',
    description: 'Xanh lá đậm, trầm.',
    color: '#006400'
  },

  // --- 5. AI ART STYLES ---
  {
    id: 'dreamy_glow_ai',
    name: 'Dreamy Glow AI',
    category: 'ai',
    prompt: 'Style: Dreamy Glow AI. Ethereal lighting, bloom effect, soft edges, magical atmosphere.',
    description: 'Ảo diệu, flare, bloom.',
    color: '#e6e6fa'
  },
  {
    id: 'anime_vibrant',
    name: 'Anime Vibrant',
    category: 'ai',
    prompt: 'Style: Anime Vibrant. Makoto Shinkai style colors. Intense blues and clouds, high saturation, artistic lighting.',
    description: 'Màu hoạt hình rực rỡ.',
    color: '#1e90ff'
  },
  {
    id: 'hyperreal_glossy',
    name: 'Hyperreal Glossy',
    category: 'ai',
    prompt: 'Style: Hyperrealistic Glossy. 3D Render look, smooth textures, perfect studio lighting, clean details.',
    description: 'Bóng mịn, như 3D render.',
    color: '#f0f8ff'
  }
];

const FilterGrid: React.FC<FilterGridProps> = ({ selectedId, onSelect, disabled }) => {
  // Group by category
  const categories = [
    { id: 'film', label: '🎞️ Film Camera (Retro/Vintage)' },
    { id: 'cinematic', label: '🎬 Màu Điện Ảnh (Cinematic)' },
    { id: 'tvc', label: '📺 TVC / Quảng Cáo' },
    { id: 'photo', label: '📷 Thể Loại Ảnh (Travel/Street)' },
    { id: 'ai', label: '🤖 AI Art Styles' },
  ];

  return (
    <div className="space-y-8 h-[500px] overflow-y-auto custom-scrollbar pr-2">
      {categories.map(cat => (
        <div key={cat.id}>
          <h4 className="text-xs font-bold text-orange-500 uppercase tracking-wider mb-3 sticky top-0 bg-[#0f172a] py-2 z-10 border-b border-slate-800">
            {cat.label}
          </h4>
          <div className="grid grid-cols-2 gap-3">
            {filters.filter(f => f.category === cat.id).map(filter => (
              <button
                key={filter.id}
                onClick={() => onSelect(filter)}
                disabled={disabled}
                className={`
                  relative flex flex-col gap-2 p-3 rounded-xl border text-left transition-all group
                  ${selectedId === filter.id 
                    ? 'bg-slate-800 border-orange-500 ring-1 ring-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.2)]' 
                    : 'bg-slate-800/40 border-slate-700 hover:bg-slate-800 hover:border-slate-500'
                  }
                  ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              >
                <div className="flex items-center gap-3">
                    {/* Color Dot */}
                    <div 
                    className="w-8 h-8 rounded-full shadow-lg border border-white/10 flex-shrink-0"
                    style={{ background: filter.color }}
                    />
                    <div className="min-w-0">
                        <div className={`font-bold text-sm truncate ${selectedId === filter.id ? 'text-orange-400' : 'text-slate-200'}`}>
                            {filter.name}
                        </div>
                    </div>
                </div>
                
                <div className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed group-hover:text-slate-400">
                    {filter.description}
                </div>

                {selectedId === filter.id && (
                  <div className="absolute top-3 right-3 w-2 h-2 bg-orange-500 rounded-full animate-pulse shadow-[0_0_5px_#f97316]" />
                )}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default FilterGrid;