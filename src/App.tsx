import React, { useState, useEffect } from 'react';
import { Camera, Users, Utensils, Zap, Copy, Check, Globe, Clock, Flame, ChevronUp, ChevronDown, MonitorPlay, Droplets, Wind, Star, Search, PlusCircle, Coffee, EyeOff, Shirt, Sparkles, Link, ShoppingBag, Key, Download, RefreshCw, X, Gift } from 'lucide-react';
import { executeAiWithFallback } from './aiService';

const cleanUnwantedPrefixes = (text: string): string => {
  if (!text) return text;
  let res = text;

  // Pattern 1: Detailed Timeline (note: characters eat together... dipping sauce...)
  const englishRegex = /Detailed Timeline\s*\(\s*note:\s*characters eat together[\s\S]*?before chewing\s*\):?/gi;
  res = res.replace(englishRegex, '');

  // Pattern 2: 详细时间轴 (注意：角色们一起吃... 再咀嚼...)
  const chineseRegex = /详细时间轴\s*\(\s*注意：角色们一起吃[\s\S]*?再咀嚼\s*\):?/gi;
  res = res.replace(chineseRegex, '');

  // Cleanup potential leftover standalone "Detailed Timeline:" or "详细时间轴:" headers
  res = res.replace(/Detailed Timeline\s*:?\s*/gi, '');
  res = res.replace(/详细时间轴\s*:?\s*/gi, '');

  // Also remove potential leading colons or empty lines
  res = res.trim();
  if (res.startsWith(':')) {
    res = res.substring(1).trim();
  }
  return res;
};

const loadSavedState = () => {
  try {
    const saved = localStorage.getItem('mukbangAppState');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.generatedPrompts && Array.isArray(parsed.generatedPrompts)) {
        parsed.generatedPrompts = parsed.generatedPrompts.map((p: any) => ({
          ...p,
          vi: cleanUnwantedPrefixes(p.vi),
          en: cleanUnwantedPrefixes(p.en),
          zh: cleanUnwantedPrefixes(p.zh)
        }));
      }
      return parsed;
    }
  } catch (e) {
    console.error("Lỗi parse saved state:", e);
  }
  return {};
};

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('mukbangAppAuth') === 'true';
  });
  const [loginTime, setLoginTime] = useState<number | null>(() => {
    const time = localStorage.getItem('mukbangAppAuthTime');
    return time ? parseInt(time, 10) : null;
  });
  const [remainingTime, setRemainingTime] = useState<string>('');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    // Keep session alive indefinitely; no auto-logout.
  }, [isAuthenticated]);

  const savedState = loadSavedState();
  const [numCharacters, setNumCharacters] = useState<number>(savedState.numCharacters ?? 1);
  const [outfitMode, setOutfitMode] = useState<string>(savedState.outfitMode ?? 'Cameo'); // 'Cameo' or 'Random'
  const [customOutfit, setCustomOutfit] = useState<string>(savedState.customOutfit ?? '');
  const [settingMode, setSettingMode] = useState<string>(savedState.settingMode ?? 'Cameo'); // 'Cameo' or 'Theme'
  const [customSetting, setCustomSetting] = useState<string>(savedState.customSetting ?? '');
  const charNamesList = ["NAM", "NGỌC", "THƯ"];
  const [theme, setTheme] = useState<string>(savedState.theme ?? 'GiantSeafood');
  const [customFood, setCustomFood] = useState<string>(savedState.customFood ?? '');
  const [duration, setDuration] = useState<number>(savedState.duration ?? 12);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedPrompts, setGeneratedPrompts] = useState<{ vi: string, en: string, zh: string }[] | null>(savedState.generatedPrompts ?? null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isCommerceMode, setIsCommerceMode] = useState<boolean>(savedState.isCommerceMode ?? false);
  const [productName, setProductName] = useState<string>(savedState.productName ?? '');
  const [productCategory, setProductCategory] = useState<string>(savedState.productCategory ?? 'Grocery');
  const [productActionDescription, setProductActionDescription] = useState<string>(savedState.productActionDescription ?? '');
  const [cameraStyle, setCameraStyle] = useState<string>(savedState.cameraStyle ?? 'Macro');
  const [eatingStyle, setEatingStyle] = useState<string>(savedState.eatingStyle ?? 'Steady');
  const [generationMode, setGenerationMode] = useState<string>(savedState.generationMode ?? 'Detailed'); // 'Detailed' or 'Fixed'
  const [syncingPromptId, setSyncingPromptId] = useState<string | null>(null);
  const [dialogueInput, setDialogueInput] = useState<string>(savedState.dialogueInput ?? '');
  const [isDialogueEnabled, setIsDialogueEnabled] = useState<boolean>(savedState.isDialogueEnabled ?? true);

  useEffect(() => {
    const stateObj = {
      numCharacters, outfitMode, customOutfit, settingMode, customSetting, theme, customFood, duration, isCommerceMode, productName, productCategory, productActionDescription, cameraStyle, eatingStyle, generationMode, generatedPrompts, dialogueInput, isDialogueEnabled
    };
    localStorage.setItem('mukbangAppState', JSON.stringify(stateObj));
  }, [numCharacters, outfitMode, customOutfit, settingMode, customSetting, theme, customFood, duration, isCommerceMode, productName, productCategory, productActionDescription, cameraStyle, eatingStyle, generationMode, generatedPrompts, dialogueInput, isDialogueEnabled]);

  const cleanJson = (str: string) => {
    // Remove markdown code blocks if present
    let cleaned = str.replace(/```json/g, '').replace(/```/g, '').trim();
    
    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      console.warn("Initial JSON parse failed, attempting to fix control characters...", e);
      // Fix: Replace literal control characters (like raw newlines, tabs) inside string values
      // This regex matches control characters (range 0-31) and escapes them
      const fixed = cleaned.replace(/[\x00-\x1f\x7f-\x9f]/g, (c) => {
        switch (c) {
          case '\n': return '\\n';
          case '\r': return '\\r';
          case '\t': return '\\t';
          default: return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4);
        }
      });
      
      try {
        parsed = JSON.parse(fixed);
      } catch (e2) {
        console.error("Fixed JSON parse failed as well:", e2);
        throw e2;
      }
    }

    const sanitizeItem = (item: any) => {
      if (!item) return item;
      if (item.timeline) {
        if (typeof item.timeline === 'string') {
          item.timeline = cleanUnwantedPrefixes(item.timeline);
        } else if (typeof item.timeline === 'object') {
          for (const key in item.timeline) {
            if (typeof item.timeline[key] === 'string') {
              item.timeline[key] = cleanUnwantedPrefixes(item.timeline[key]);
            }
          }
        }
      }
      return item;
    };

    if (Array.isArray(parsed)) {
      return parsed.map(sanitizeItem);
    } else if (typeof parsed === 'object') {
      return sanitizeItem(parsed);
    }

    return parsed;
  };

  const handleSyncPrompt = async (promptId: string) => {
    const prompt = generatedPrompts?.find(p => p.id === promptId);
    if (!prompt) return;

    setSyncingPromptId(promptId);
    try {
      const responseStr = await executeAiWithFallback(apiKeys, activeApiKeyIndex, setActiveApiKeyIndex, async (genAI) => {
        const response = await genAI.models.generateContent({
          model: "gemini-3.5-flash",
          contents: "You are a professional translator. Translate the text directly and return a valid JSON object matching this schema: {\"en\": \"English translation\", \"zh\": \"Chinese translation\"}. IMPORTANT: Output MUST be a valid JSON string. Escape all newlines as \\n. DO NOT translate or change character names: NAM, NGỌC, THƯ. Keep them exactly as they are in all languages.\n\nVietnamese text:\n" + prompt.vi
        });
        return response.text;
      });

      const parsed = cleanJson(responseStr);

      if (parsed.en && parsed.zh) {
        setGeneratedPrompts(prev => prev?.map(p => 
          p.id === promptId ? { ...p, en: cleanUnwantedPrefixes(parsed.en), zh: cleanUnwantedPrefixes(parsed.zh) } : p
        ) || null);
      }
    } catch (e) {
      console.error("Lỗi đồng bộ:", e);
      alert("Đồng bộ thất bại, vui lòng kiểm tra API key v\u00e0 thử lại.");
    } finally {
      setSyncingPromptId(null);
    }
  };

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme);
    setGeneratedPrompts(null);
    setNumCharacters(1);
    setOutfitMode('Cameo');
    setCustomOutfit('');
    setSettingMode('Cameo');
    setCustomSetting('');
    setCustomFood('');
    setDuration(12);
    setIsCommerceMode(false);
    setProductName('');
    setProductCategory('Grocery');
    setProductActionDescription('');
    setCameraStyle('Macro');
    setEatingStyle('Steady');
  };

  // API Key State
  const [apiKeys, setApiKeys] = useState<string[]>([]);
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(true);
  const [showPromoPopup, setShowPromoPopup] = useState<boolean>(false);
  const [tempApiKeysInput, setTempApiKeysInput] = useState<string>('');
  const [activeApiKeyIndex, setActiveApiKeyIndex] = useState<number>(0);

  useEffect(() => {
    const storedKeys = localStorage.getItem('geminiApiKeys');
    if (storedKeys) {
      try {
        const parsed = JSON.parse(storedKeys);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setApiKeys(parsed);
          setTempApiKeysInput(parsed.join('\n'));
          setShowApiKeyModal(false);
        }
      } catch (e) {
        console.error("Lỗi parse API Keys:", e);
      }
    }
  }, []);

  const handleSaveApiKeys = () => {
    const keys = tempApiKeysInput.split('\n').map(k => k.trim()).filter(k => k.length > 0);
    if (keys.length > 0) {
      setApiKeys(keys);
      localStorage.setItem('geminiApiKeys', JSON.stringify(keys));
      setShowApiKeyModal(false);
      setActiveApiKeyIndex(0);
    } else {
      alert("Vui lòng nhập ít nhất 1 API key.");
    }
  };

  const themes = [
    { id: 'Random', name: 'Ngẫu nhiên (AI chọn)', icon: '🎲', category: 'Thiết lập & Tự chọn' },
    { id: 'GiantSeafood', name: 'Hải Sản Khổng Lồ', icon: '🦀', category: 'Món Hải sản' },
    { id: 'ShellfishWorld', name: 'Thế Giới Các Món Ốc', icon: '🐚', category: 'Món Hải sản' },
    { id: 'LobsterFeast', name: 'Tôm Hùm Sốt Bơ Tỏi', icon: '🦞', category: 'Món Hải sản' },
    { id: 'SpicyOctopusThai', name: 'Râu Bạch Tuộc Sốt Thái Siêu Cay', icon: '🐙', category: 'Món Hải sản' },
    { id: 'SpicySquidThai', name: 'Mực Sốt Thái Siêu Cay', icon: '🦑', category: 'Món Hải sản' },
    { id: 'SpicyMixed', name: 'Combo Đồ Cay', icon: '🔥', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'FriedCrispy', name: 'Combo Đồ Chiên Rán', icon: '🍗', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'SpicyNoodles', name: 'Mì Cay 7 Cấp Độ', icon: '🌶️', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'SushiSashimi', name: 'Sushi & Sashimi', icon: '🍣', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'BoiledMixed', name: 'Combo Đồ Luộc & Healthy', icon: '🥬', category: 'Thanh đạm & Ăn chay' },
    { id: 'RawSpicy', name: 'Cua Ngâm Tương & Tôm Sống', icon: '🦐', category: 'Món Hải sản' },
    { id: 'SweetCombo', name: 'Combo Đồ Ngọt & Bánh', icon: '🍰', category: 'Đồ ngọt & Tráng miệng' },
    { id: 'BunDauMamTom', name: 'Bún Đậu Mắm Tôm', icon: '🥢', category: 'Mẹt đặc sản & Truyền thống' },
    { id: 'GiantPho', name: 'Phở Bò Khổng Lồ', icon: '🍜', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GiantBunRieu', name: 'Bún Riêu Cua Bắp Bò (Bát khổng lồ)', icon: '🍜', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GiantPhoGa', name: 'Phở Gà Ta Cánh Đùi (Bát khổng lồ)', icon: '🥣', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GiantBunThitNuong', name: 'Bún Thịt Nướng Chả Giò (Bát khổng lồ)', icon: '🥗', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GiantHuTieu', name: 'Hủ Tiếu Nam Vang Đầy Đủ (Bát khổng lồ)', icon: '🍜', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GiantBunThang', name: 'Bún Thang Hà Nội Cổ Truyền (Bát khổng lồ)', icon: '🥣', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GiantBunHaiSan', name: 'Bún Hải Sản Chua Cay (Bát khổng lồ)', icon: '🦐', category: 'Món Hải sản' },
    { id: 'BanhMiChao', name: 'Bánh Mì Chảo Đầy Ú Nụ', icon: '🍳', category: 'Mẹt đặc sản & Truyền thống' },
    { id: 'TomYumHotpot', name: 'Lẩu Thái Tom Yum', icon: '🍲', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'ComTam', name: 'Cơm Tấm Sườn Bì', icon: '🍛', category: 'Mẹt đặc sản & Truyền thống' },
    { id: 'BunBoHue', name: 'Bún Bò Huế Đậm Vị', icon: '🥣', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GiantPhoBoTai', name: 'Phở Bò Tái Lăn Khổng Lồ', icon: '🍜', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GiantBunCa', name: 'Bún Cá Rô Đồng Khổng Lồ', icon: '🥣', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'GrilledLambLeg', name: 'Đùi Cừu Nướng Mật', icon: '🍖', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'ClayBakedChicken', name: 'Gà Nướng Đất Sét', icon: '🍗', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'GiantBurger', name: 'Burger Khổng Lồ', icon: '🍔', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'SeafoodPizza', name: 'Pizza Phô Mai', icon: '🍕', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'WagyuSteak', name: 'Bít Tết Bò Wagyu', icon: '🥩', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'BBQRibs', name: 'Sườn Nướng BBQ', icon: '🍖', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'KoreanAssorted', name: 'Mẹt Đồ Hàn', icon: '🍙', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'WesternFruit', name: 'Trái Cây Cốt Dừa', icon: '🥥', category: 'Đồ ngọt & Tráng miệng' },
    { id: 'GiantCandy', name: 'Khay Kẹo Khổng Lồ', icon: '🍬', category: 'Đồ ngọt & Tráng miệng' },
    { id: 'NhaTrangSkewers', name: 'Nem Nướng Nha Trang', icon: '🍢', category: 'Mẹt đặc sản & Truyền thống' },
    { id: 'GiantBanhXeo', name: 'Bánh Xèo Khổng Lồ', icon: '🌮', category: 'Mẹt đặc sản & Truyền thống' },
    { id: 'PekingDuck', name: 'Vịt Quay Bắc Kinh', icon: '🦆', category: 'Mẹt đặc sản & Truyền thống' },
    { id: 'Vegetarian', name: 'Mâm Đồ Chay', icon: '🥦', category: 'Thanh đạm & Ăn chay' },
    { id: 'GiantSquid', name: 'Mực Khổng Lồ Nướng', icon: '🦑', category: 'Món Hải sản' },
    { id: 'JamonHam', name: 'Đùi Lợn Muối', icon: '🐖', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'SausageTray', name: 'Xúc Xích Phô Mai', icon: '🌭', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'SpringRolls', name: 'Gỏi Cuốn Tôm Thịt', icon: '🌯', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'SweetSoup', name: 'Combo Chè Hẻm', icon: '🍧', category: 'Đồ ngọt & Tráng miệng' },
    { id: 'GrilledSnakehead', name: 'Cá Lóc Nướng Trui', icon: '🐟', category: 'Mẹt đặc sản & Truyền thống' },
    { id: 'SpaghettiCheese', name: 'Mì Ý Sốt Bò Băm', icon: '🍝', category: 'Món sợi, Món nước & Lẩu' },
    { id: 'DurianFruit', name: 'Sầu Riêng Chín Cây', icon: '🍈', category: 'Đồ ngọt & Tráng miệng' },
    { id: 'IceCreamTray', name: 'Kem Khay Bốc Khói', icon: '🍦', category: 'Đồ ngọt & Tráng miệng' },
    { id: 'GiantBibimbap', name: 'Cơm Trộn Hàn Quốc', icon: '🍳', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'HotTakoyaki', name: 'Khay Takoyaki', icon: '🐙', category: 'Đồ Nướng, Rán, BBQ & Đồ ăn nhanh' },
    { id: 'Custom', name: 'Món ăn tùy chọn', icon: '✍️', category: 'Thiết lập & Tự chọn' }
  ];

  const cameraStyles = [
    { id: 'Macro', name: 'Cận cảnh (Macro)', icon: '🔍', descriptions: { vi: 'Macro/Close-up, tập trung vào chi tiết và bề mặt đồ ăn.', en: 'Macro/Close-up, focusing on food details and textures.', zh: '微距/特写，聚焦食物细节和纹理。' } },
    { id: 'Fixed', name: 'Góc máy cố định', icon: '🎥', descriptions: { vi: 'Góc máy cố định (Fixed), khung hình trung bình, ổn định.', en: 'Fixed camera angle, medium shot, stable and consistent.', zh: '固定摄影机角度，中景，稳定且一致。' } },
    { id: 'ZoomIn', name: 'Zoom gần đồ ăn', icon: '🔎', descriptions: { vi: 'Slow Zoom mượt mà vào món ăn đang được nhân vật ăn.', en: 'Smooth slow zoom into the food being eaten by the characters.', zh: '平滑地慢速放大角色正在吃的食物。' } },
    { id: 'TopDown', name: 'Góc quay từ trên xuống', icon: '📐', descriptions: { vi: 'Top-down shot, bao quát toàn bộ mâm thức ăn từ trên cao.', en: 'Top-down shot, overlooking the entire food tray from above.', zh: '俯拍镜头，从上方俯瞰整个食物托盘。' } },
    { id: 'Dynamic', name: 'Linh hoạt (Pan/Tilt)', icon: '🔄', descriptions: { vi: 'Chuyển động linh hoạt (Dynamic), lia máy mượt mà xung quanh đồ ăn.', en: 'Dynamic movement, smooth pan/tilt around the food.', zh: '动态运动，在食物周围平稳平移/倾斜。' } },
    { id: 'Handheld', name: 'Cầm tay (Handheld)', icon: '🤳', descriptions: { vi: 'Góc quay cầm tay hơi rung lắc nhẹ, tạo cảm giác chân thực, đời thường.', en: 'Handheld shot with slight tremors, creating a realistic, everyday feel.', zh: '手持镜头，轻微颤抖，营造出生动感。' } },
    { id: 'Rotate', name: 'Xoay tròn (Orbit)', icon: '🎡', descriptions: { vi: 'Máy quay xoay tròn quanh mâm đồ ăn để thấy mọi góc độ.', en: 'The camera orbits around the food tray to show all angles.', zh: '摄影机绕着食物盘旋转，展示所有角度。' } },
    { id: 'POV', name: 'Góc nhìn thứ nhất (POV)', icon: '👤', descriptions: { vi: 'Góc nhìn POV từ mắt nhân vật đang chuẩn bị ăn.', en: 'POV shot from the eyes of the character about to eat.', zh: '从准备进食的角色眼中看到的 POV 镜头。' } },
  ];

  const eatingStyles = [
    { id: 'Steady', name: 'Bình tĩnh', icon: '🧘', descriptions: { vi: 'Ăn từ tốn, bình tĩnh, thưởng thức kỹ từng miếng.', en: 'Eating calmly, steady, enjoying every bite thoroughly.', zh: '从容地吃，稳重，仔细享受每一口。' } },
    { id: 'Hectic', name: 'Dồn dập', icon: '⚡', descriptions: { vi: 'Ăn nhanh, dồn dập, cắn miếng lớn liên tục, nhai vội vã.', en: 'Eating fast, hectic, taking large continuous bites, chewing rapidly.', zh: '快节奏，忙碌地大口吃，快速咀嚼。' } },
    { id: 'Elegant', name: 'Lịch thiệp', icon: '✨', descriptions: { vi: 'Ăn nhẹ nhàng, phong thái sang trọng, cử chỉ lịch sự.', en: 'Eating gently, elegant posture, polite gestures.', zh: '斯文地吃，风格优雅，举止得体。' } },
    { id: 'Messy', name: 'Nhiệt tình', icon: '🤤', descriptions: { vi: 'Ăn say mê, nước sốt dính đầy môi, biểu cảm cực kỳ thèm thuồng.', en: 'Eating passionately, sauce smeared on lips, extremely craving expression.', zh: '吃得津津有味，满脸酱汁，极度渴望的表情。' } },
    { id: 'Gulping', name: 'Nhồm nhoàm', icon: '👄', descriptions: { vi: 'Nhai đầy mồm, phồng má, biểu cảm cực kỳ thỏa mãn khi nhai.', en: 'Gulping, mouth full, puffed cheeks, extremely satisfied expression while chewing.', zh: '大口咀嚼，鼓起面颊，咀嚼时表情极其满足。' } },
    { id: 'Slurping', name: 'Húp sồn sột', icon: '🍜', descriptions: { vi: 'Húp nước dùng hoặc mì sồn sột, tạo âm thanh ASMR đặc trưng.', en: 'Slurping broth or noodles, creating characteristic ASMR sounds.', zh: '呼噜呼噜地喝汤 hoặc 吃面，产生典型的 ASMR 声音。' } },
    { id: 'Spicy', name: 'Cay xè lưỡi', icon: '🌶️', descriptions: { vi: 'Ăn đồ cực cay, vừa ăn vừa hít hà, mặt đỏ bừng, toát mồ hôi.', en: 'Eating extremely spicy food, gasping while eating, red face, sweating.', zh: '大口吃极辣 of 食物，边吃边哈气，脸红流汗。' } },
    { id: 'Gnawing', name: 'Gặm nhiệt tình', icon: '🍗', descriptions: { vi: 'Gặm xương hoặc sườn nhiệt tình, tận hưởng cảm giác xé thịt.', en: 'Gnawing on bones or ribs enthusiastically, enjoying the meat tearing sensation.', zh: '热情地啃骨头 or 肋骨，享受撕裂肉的感觉。' } },
    { id: 'SauceDipping', name: 'Chấm đẫm sốt', icon: '🥫', descriptions: { vi: 'Chấm thật đẫm nước sốt, nhấc lên để nước sốt chảy tí tách rồi ăn.', en: 'Dipping deeply in sauce, letting the sauce drip before eating.', zh: '蘸满酱汁，让酱汁滴落后再吃。' } },
    { id: 'ThoroughMixing', name: 'Trộn đều tay', icon: '🥣', descriptions: { vi: 'Trộn đều liên tục đồ ăn với các loại gia vị, nước sốt rồi mới thưởng thức.', en: 'Thoroughly mixing food with spices and sauces before eating.', zh: '吃前将食物与香料和酱汁充分混合。' } },
    { id: 'SavoringDelicately', name: 'Nhấm nháp thưởng thức', icon: '😋', descriptions: { vi: 'Ăn từng chút một, nhắm mắt tận hưởng hương vị tinh tế của món ăn.', en: 'Eating bit by bit, closing eyes to savor the delicate flavor of the food.', zh: '一点一点地吃，闭上眼睛品味食物的精致美味。' } },
    { id: 'ChopstickAction', name: 'Gắp đũa liên tục', icon: '🥢', descriptions: { vi: 'Gắp đũa liên tục không ngừng nghỉ, thao tác nhanh nhẹn dứt khoát.', en: 'Using chopsticks continuously and rapidly, swift and decisive moves.', zh: '不停且快速地动筷子，动作敏捷果断。' } },
    { id: 'WrappingFood', name: 'Tự biên tự diễn (Tự cuốn)', icon: '🌯', descriptions: { vi: 'Tự tay dùng bánh tráng hoặc rau cuốn thức ăn thật khéo léo, chấm đẫm sốt rồi cắn rộp rộp.', en: 'Meticulously wrapping food in rice paper or vegetable sheets, dipping in sauce and crunching.', zh: '亲手用米纸或蔬菜巧妙地包裹食物，蘸酱后大口咬下。' } },
    { id: 'DeepBiting', name: 'Cắn ngập răng', icon: '👄', descriptions: { vi: 'Cắn ngập răng vào đùi, miếng thịt to hoặc cuộn thức ăn, biểu cảm cực sung sướng.', en: 'Taking giant deep bites into meat chunks or rolls with ecstatic facial expressions.', zh: '大口咬下面包、大块肉 or 卷饼，露出狂喜的表情。' } },
    { id: 'PraisingFood', name: 'Vừa ăn vừa xuýt xoa', icon: '🗣️', descriptions: { vi: 'Vừa ăn vừa gật gù khen ngon, biểu cảm thích thú rạng rỡ và thốt lên trầm trồ.', en: 'Nodding and praising the taste while eating, with an delighted and amazed expression.', zh: '边吃边点头夸赞美味，神情愉悦惊叹。' } },
  ];

  const veggies = [
    { vi: "xà lách xoăn xanh mướt, cà chua bi đỏ mọng, ngô ngọt vàng ươm và dưa chuột bao tử giòn", en: "curly green lettuce, juicy red cherry tomatoes, golden sweet corn, and crisp baby cucumbers", zh: "翠绿的卷生菜，多汁的红圣女果，金黄的甜玉米和清脆的小黄瓜" },
    { vi: "ớt chuông 3 màu (xanh, đỏ, vàng) thái lát rực rỡ, bắp cải tím và măng tây xanh hấp sơ", en: "vibrant sliced tri-color bell peppers, purple cabbage, and lightly steamed green asparagus", zh: "亮眼的三色灯笼椒片，紫甘蓝和清蒸绿芦笋" },
    { vi: "rau thơm tươi xanh, dứa vàng mật, cà rốt tỉa hoa rực rỡ và đậu rồng xanh mướt", en: "fresh green herbs, honey yellow pineapple, vibrantly carved carrots, and lush green winged beans", zh: "新鲜青香草，蜜黄色菠萝，鲜艳的雕花胡萝卜和翠绿的四棱豆" }
  ];

  const drinks = [
    { vi: "ly nước ép cam tươi có đá lấp lánh và lát cam trang trí", en: "fresh orange juice with sparkling ice and an orange slice garnish", zh: "新鲜橙汁配晶莹冰块和橙片装饰" },
    { vi: "lon Coca-Cola đầy bọt sủi lấp lánh với những hạt sương lạnh bám quanh vỏ lon", en: "fizzy Coca-Cola with carbonated bubbles and cold condensation on the can", zh: "满是气泡的冰镇可乐，罐身挂满冷霜" },
    { vi: "ly trà đào sả thơm lừng với miếng đào vàng óng và lá bạc hà", en: "aromatic peach lemongrass tea with golden peach slices and mint leaves", zh: "芳香的桃子香茅茶配金色桃片和薄荷叶" }
  ];

  // randomOutfits removed

  const handleDurationChange = (type) => {
    if (type === 'plus') setDuration(prev => prev + 12);
    else setDuration(prev => Math.max(12, prev - 12));
  };

  const getFoodDescription = (selectedTheme: string) => {
    const themeToUse = selectedTheme === 'Random' 
      ? themes[Math.floor(Math.random() * (themes.length - 2)) + 1].id // Skip Random and Custom
      : selectedTheme;

    const variations = [
      "hấp dẫn", "đầy ắp", "siêu khổng lồ", "nóng hổi", "rực rỡ sắc màu"
    ];
    const v = variations[Math.floor(Math.random() * variations.length)];

    switch(themeToUse) {
      case 'GiantSeafood': {
        const seafoodVariants = [
          { 
            vi: `Khay hải sản ${v}: 2 con cua hoàng đế đỏ au, 5 con bào ngư lớn phủ sốt mỡ hành xanh mướt, 10 con tôm hùm đất sốt cajun đỏ thẫm.`, 
            en: `A ${v} seafood tray: 2 bright red King Crabs, 5 large abalones with green scallion oil, 10 crawfish in dark red Cajun sauce.`, 
            zh: `一盘${v}的海鲜拼盘：2只通红的帝王蟹，5只铺满翠绿葱油的大鲍鱼，10只深红卡真酱小龙虾。` 
          },
          {
            vi: `Mâm hải sản nướng mâm đồng ${v}: Tôm hùm Alaska nướng phô mai, mực trứng nướng muối ớt, bạch tuộc sốt sa tế đỏ rực.`,
            en: `A ${v} grilled seafood platter: Alaska lobster with cheese, grilled squid with chili salt, and bright red sate octopus.`,
            zh: `${v}的烤海鲜大拼盘：芝士焗阿拉斯加龙虾，红椒盐烤鱿鱼，以及火红沙茶酱烤章鱼。`
          }
        ];
        return seafoodVariants[Math.floor(Math.random() * seafoodVariants.length)];
      }
      case 'ShellfishWorld': {
        const shellfishVariants = [
          {
            vi: `Mâm ốc đa dạng ${v}: ốc hương xào trứng muối vàng ruộm, ốc móng tay xào rau muống xanh ngắt, ốc len xào dừa trắng ngậy.`,
            en: `A ${v} diverse shellfish platter: snails in golden salted egg sauce, razor clams with vibrant green morning glory, sea snails in creamy white coconut sauce.`,
            zh: `${v}的多样化贝类拼盘：金黄咸蛋黄酱炒花螺，翠绿空心菜炒蛏子，奶白椰汁炒大螺。`
          },
          {
            vi: `Khay ốc nướng lửa hồng ${v}: Sò lông nướng mỡ hành lạc rang, ốc nhồi thịt hấp sả, hàu nướng phô mai tan chảy.`,
            en: `A ${v} grilled shell tray: Grilled blood cockles with scallion oil, steamed stuffed snails with lemongrass, and melted cheese oysters.`,
            zh: `${v}的炭烤贝类托盘：葱油花生酱烤毛蚶，香茅蒸酿田螺，以及融化芝士焗生蚝。`
          }
        ];
        return shellfishVariants[Math.floor(Math.random() * shellfishVariants.length)];
      }
      case 'LobsterFeast': {
        const lobsterVariants = [
          {
            vi: `Khay tôm hùm thượng hạng ${v}: 3 con tôm hùm lớn phủ đầy sốt bơ tỏi vàng óng, phô mai chảy béo ngậy.`,
            en: `Premium lobster tray ${v}: 3 large lobsters drenched in golden garlic butter sauce, creamy melted cheese.`,
            zh: `${v}顶级龙虾拼盘：3只浇满金黄蒜香奶油酱的大龙虾，浓郁拉丝奶酪。`
          },
          {
            vi: `Đại tiệc tôm hùm đất ${v}: Tôm hùm đất sốt bơ cay nồng, ngô ngọt, xúc xích và khoai tây bi.`,
            en: `A ${v} crawfish feast: Spicy butter sauce crawfish, sweet corn, sausages, and baby potatoes.`,
            zh: `${v}小龙虾盛宴：香辣奶油酱小龙虾，甜玉米，香肠和小土豆。`
          }
        ];
        return lobsterVariants[Math.floor(Math.random() * lobsterVariants.length)];
      }
      case 'SpicyMixed': {
        const spicyVariants = [
          {
            vi: `Combo đỏ rực rỡ ${v}: gà chiên sốt cay Hàn Quốc đỏ bóng, tteokbokki dẻo quánh, kim chi đỏ thẫm.`,
            en: `A ${v} vibrant red combo: shiny red Korean spicy fried chicken, chewy tteokbokki, dark red kimchi.`,
            zh: `${v}火红特供组合：红亮辛辣的韩式炸鸡，软糯的炒年糕，深红泡菜。`
          },
          {
            vi: `Khay chân gà sả tắc ${v}: Chân gà rút xương ngâm sả tắc cay nồng, gân bò dầm cóc bao tử giòn tan.`,
            en: `A ${v} spicy chicken feet tray: Boneless chicken feet marinated with lemongrass and kumquat, crunchy beef tendon with baby ambarella.`,
            zh: `${v}酸辣凤爪托盘：香辣酸豆风味无骨鸡爪，清脆牛筋配小沙梨。`
          }
        ];
        return spicyVariants[Math.floor(Math.random() * spicyVariants.length)];
      }
      case 'FriedCrispy': {
        const friedVariants = [
          {
            vi: `Khay đồ chiên vàng ruộm ${v}: đùi gà rán giòn tan, khoai tây chiên lắc phô mai, mực vòng chiên xù.`,
            en: `A ${v} crispy golden tray: crunchy fried chicken drumsticks, cheese-shaked fries, breaded calamari rings.`,
            zh: `${v}金黄酥脆拼盘：嘎嘣脆的炸鸡腿，芝士薯条，酥炸鱿鱼圈. `
          },
          {
            vi: `Mẹt nem chua rán ${v}: Nem chua rán giòn, phô mai que kéo sợi, khoai tây mặt cười ngộ nghĩnh.`,
            en: `A ${v} fried fermented pork roll tray: Crispy fried fermented pork rolls, stretchy cheese sticks, funny smiley fries.`,
            zh: `${v}炸酸肉拼盘：酥炸酸肉，拉丝芝士棒，可爱笑脸薯条。`
          }
        ];
        return friedVariants[Math.floor(Math.random() * friedVariants.length)];
      }
      case 'SpicyNoodles': return {
        vi: "Thố mì cay khổng lồ: sợi mì vàng óng trong nước dùng đỏ sẫm, phủ đầy tôm tươi, mực viên, nấm linh chi trắng, bò viên và lớp trứng chần lòng đào đẹp mắt, điểm xuyết hành lá xanh và ớt lát",
        en: "Giant spicy noodle bowl: golden noodles in dark red broth, topped with fresh shrimp, squid balls, white shimeji mushrooms, beef balls, and a beautiful poached egg, garnished with green onions and sliced chilies",
        zh: "巨型辣味汤面：深红汤头里的金黄面条，铺满鲜虾、鱿鱼丸、白灵菇、牛肉丸和漂亮的温泉蛋，点缀着绿葱花和辣椒片"
      };
      case 'SushiSashimi': return {
        vi: "Mâm Nhật Bản rực rỡ: các lát sashimi cá hồi cam tươi, cá ngừ đỏ mọng, tôm ép trứng vàng-xanh, sushi bọc lươn nâu bóng, kèm gừng hồng nhạt và khối mù tạt xanh lá cây bắt mắt",
        en: "Vibrant Japanese platter: bright orange salmon sashimi, juicy red tuna, yellow/green shrimp with roe, shiny brown eel sushi, served with light pink ginger and a pop of green wasabi",
        zh: "鲜艳的和风拼盘：鲜橙色的三文鱼片，深红的金枪鱼，黄绿色的虾籽虾，棕亮的鳗鱼寿司，配上淡粉色姜片和翠绿的山葵"
      };
      case 'BoiledMixed': return {
        vi: "Khay Healthy xanh mát: súp lơ xanh mướt, ngô bao tử vàng nhạt, trứng luộc lòng đào vàng óng, thịt ức gà trắng nõn, kèm những lát bơ sáp xanh ngọc và nước chấm tương đen tương phản",
        en: "Fresh green healthy tray: vibrant green broccoli, baby corn, golden soft-boiled eggs, snow-white chicken breast, with jade green avocado slices and contrasting black dipping sauce",
        zh: "清爽健康拼盘：翠绿西兰花，淡黄小玉米，金黄溏心蛋，雪白鸡胸肉，配上翡翠色的牛油果片和深色蘸酱"
      };
      case 'RawSpicy': return {
        vi: "Combo hải sản sống độc đáo: cua ngâm tương đen óng ánh gạch đỏ, tôm sống sốt thái đỏ cam rực lửa, mực sống trong veo, rắc rất nhiều vừng trắng, tỏi lát xanh và ớt đỏ xắt nhỏ",
        en: "Unique raw seafood combo: soy-marinated crabs with bright red roe, fiery red-orange Thai sauce raw shrimp, crystal clear raw squid, topped with white sesame, green garlic slices, and red chilies",
        zh: "特色生腌拼盘：黑亮酱汁浸泡且带红膏的酱蟹，火红泰式酱生虾，晶莹剔透的生小鱿鱼，撒满白芝麻、绿蒜片和红椒末"
      };
      case 'SweetCombo': return {
        vi: "Khay tráng miệng đa sắc: bánh Macaron đủ màu tím, hồng, xanh, bánh gato phủ kem trắng điểm dâu tây đỏ, thạch trái cây trong suốt chứa những miếng xoài vàng và kiwi xanh lá",
        en: "Multi-colored dessert tray: purple, pink, and blue Macarons, white cream cake with red strawberries, transparent fruit jelly with yellow mango and green kiwi chunks",
        zh: "缤纷甜点拼盘：紫、粉、蓝色的马卡龙，点缀着红草莓的奶油蛋糕，藏着黄芒果和绿奇异果块的透明果冻"
      };
      case 'BunDauMamTom': return {
        vi: "Mẹt bún đậu mắm tôm siêu to: bún lá trắng ngần, đậu hũ chiên vàng giòn rụm, thịt chân giò luộc, chả cốm xanh mướt dẻo thơm, dồi sụn nướng xém cạnh, ăn kèm mắm tôm đánh bọt trắng xốp vắt chanh ớt rực rỡ.",
        en: "Giant Bun Dau Mam Tom tray: pristine white pressed vermicelli, crispy golden fried tofu, boiled pork leg, green young rice sausage, char-grilled cartilage sausage, served with fluffy whipped shrimp paste with lemon and chili.",
        zh: "巨型虾酱豆腐米粉拼盘：洁白压实的米粉块，外酥里嫩的金黄炸豆腐，白水煮猪腿肉，翠绿软糯的青米肠，烤至微焦的软骨肠，配上挤了柠檬和辣椒的蓬松虾酱。"
      };
      case 'GiantPho': return {
        vi: "Tô phở bò khổng lồ bốc khói nghi ngút: nước dùng trong vắt thanh ngọt, bánh phở mềm dai, xếp đầy những lát thịt bò tái hồng đào, gầu bò mỡ vàng giòn, bò viên nảy sần sật, rắc đầy hành lá xanh.",
        en: "Steaming giant bowl of Beef Pho: clear sweet broth, soft and chewy white rice noodles, topped with pink medium-rare beef slices, crispy yellow fatty brisket, bouncy beef meatballs, sprinkled with green onions.",
        zh: "热气腾腾的巨无霸牛肉河粉：清澈鲜甜的高汤，软弹的白色河粉，铺满粉红的半熟牛肉片、酥脆金黄的肥牛、Q弹的牛肉丸，撒上翠绿的葱花。"
      };
      case 'WagyuSteak': return {
        vi: "Khay phi lê bò Wagyu A5 nướng cực kỳ đầy ắp: hai tảng thịt xém mặt ngoài rỉ mỡ xèo xèo, thái ngang lộ ra phần lõi hồng đào medium-rare có các đường vân mỡ cẩm thạch trắng lấp lánh, chảy nước thịt tràn trề.",
        en: "Premium grilled A5 Wagyu beef fillet tray overflowing with meat: two steaks sporting seared crusts sizzling with fat, thinly sliced to reveal a medium-rare pink center with glittering white marbling, overflowing with meat juices.",
        zh: "极多顶级碳烤A5和牛菲力托盘：两块外表烤至焦褐滋滋冒油 of 牛排，切片可见粉嫩的半熟内里与闪亮的白大理石花纹，肉汁满满。"
      };
      case 'SpicyOctopusThai': return {
        vi: "Mâm râu bạch tuộc sốt thai siêu cay khổng lồ: những xúc tu râu bạch tuộc to dày luộc chín tới giòn sần sật béo ngậy, phủ ngập sốt thái đỏ cam cay nồng chua ngọt rực rỡ, kèm các lát xoài xanh chua giòn, cóc non nguyên trái, tỏi lát xiên, rắc vừng trắng bùi ngùi và sả băm thơm phức.",
        en: "Steaming giant tray of Thai-style spicy octopus tentacles: thick, juicy octopus tentacles boiled perfectly to a crispy, bouncy texture, smothered in vibrant sweet-sour fiery red-orange Thai sauce, served with crunchy green mango slices, baby ambarella, whole garlic cloves, sprinkled with fragrant sesame seeds and minced lemongrass.",
        zh: "巨无霸泰式酸辣章鱼足大盘：肥美厚实的章鱼足煮得恰到好处、Q弹爽脆，淋满红亮诱人的泰式酸辣酱汁，搭配清脆的青芒果片、小沙梨、整瓣大蒜，撒上芝麻和香茅碎。"
      };
      case 'SpicySquidThai': return {
        vi: "Khay mực sốt thai siêu cay ngập tràn: mực ống nguyên con ú nu dày thịt luộc chín tới cắt khoanh giòn ngọt đậm đà, tắm mình trong dòng sốt thái đỏ rực cay xé lưỡi, bày biện cùng dưa chuột thái lát, cà chua bi tươi rói, sả thái vát mỏng và các lát ớt đỏ cay nồng rực rỡ.",
        en: "Grand platter of Thai-style ultra-spicy squid: whole plump squids cooked to a sweet and tender crunch, sliced into rings and drenched in tongue-numbing crimson Thai sauce, beautifully arranged with cucumber slices, sweet cherry tomatoes, thinly sliced lemongrass, and bright fiery red chili slices.",
        zh: "巨型泰式极辣鱿鱼拼盘：整头肥美多汁的鲜鱿鱼煮至Q弹，切成长圈，浸泡在红亮香辣的泰式酱汁中，并摆放着黄瓜片、小番茄、薄切香茅和红火的辣椒片."
      };
      default: return {
        vi: `Mâm đồ ăn ${v} đầy ắp thịnh soạn hấp dẫn chứa rất nhiều món ngon đa dạng, ngập tràn thức ăn xếp chồng cao.`,
        en: `A ${v} extremely full, glorious, and mouth-watering food platter with an abundant and rich variety of delicious items piled high.`,
        zh: `${v}丰盛诱人、满满当当的食物大餐盘，摆放着极其丰富、堆积如山的各种美味佳肴。`
      };
    }
  };

  const generatePrompts = async () => {
    if (apiKeys.length === 0) {
      alert("Vui lòng nhập API Key để sử dụng các tính năng AI của hệ thống.");
      setShowApiKeyModal(true);
      return;
    }

    setIsGenerating(true);
    setGeneratedPrompts(null);
    const sessionSeed = Math.floor(Math.random() * 1000000);
    const numPrompts = Math.floor(duration / 12);

    const themeName = theme === 'Custom' ? customFood : themes.find(t => t.id === theme)?.name;
    const eatingName = eatingStyles.find(es => es.id === eatingStyle)?.name;
    const eatingDesc = eatingStyles.find(es => es.id === eatingStyle)?.descriptions.vi;
    const cameraName = cameraStyles.find(c => c.id === cameraStyle)?.name;

    const extraThemeInstruction = theme === 'ShellfishWorld' ? '\n- LƯU Ý ĐẶC BIỆT (Chủ đề Ốc): Bắt buộc phải có chi tiết hành động nhân vật dùng tăm hoặc dụng cụ để "nhể ốc", lấy phần thịt ốc mọng nước ra khỏi vỏ và chấm vào nước chấm trong timeline chi tiết của tất cả các part.' : '';

    const defaultProductAction = "đặt cố định 1 vị trí cạnh đồ ăn, hiển thị rõ thông tin sản phẩm và logo trong khung hình video";
    const commerceInstruction = isCommerceMode ? `\n- TÍCH HỢP SẢN PHẨM: TUYỆT ĐỐI KHÔNG sử dụng tên thật của sản phẩm ("${productName}") trong bất kỳ câu kịch bản hay mô tả hành động, timeline nào. Thay vào đó, bắt buộc phải dùng từ gọi chung là "sản phẩm" (cho Tiếng Việt), "product" (cho Tiếng Anh), "产品" (cho Tiếng Trung). Tuyệt đối tránh ghi cụ thể tên "${productName}" trong phần mô tả hành động hay rải rác trong timeline.` : '';

    const outfitInstruction = outfitMode === 'Cameo'
      ? `\n- TRANG PHỤC: Hãy điền giá trị "suggestedOutfit" là "${charNamesList.slice(0, numCharacters).join(', ')}" trong kịch bản.`
      : (customOutfit 
          ? `\n- TRANG PHỤC: Sử dụng chính xác trang phục sau cho nhân vật: "${customOutfit}" (Không mô tả dài dòng thêm).`
          : `\n- TRANG PHỤC: Hãy tự gợi ý và mô tả ngắn gọn trang phục (gồm loại áo/quần/váy, màu sắc, phong cách) phù hợp với chủ đề món ăn.`);

    const settingInstruction = settingMode === 'Cameo'
      ? "\n- BỐI CẢNH: Sử dụng bối cảnh cameo gốc. Điền giá trị \"suggestedSetting\" là \"Giữ nguyên bối cảnh gốc, môi trường gốc, background gốc, không thay đổi không gian, sử dụng bối cảnh gốc từ cameo\" (và bản dịch tương ứng đối với en/zh)."
      : (customSetting 
          ? `\n- BỐI CẢNH: Yêu cầu bối cảnh: ${customSetting}. Hãy tự gợi ý và mô tả ngắn gọn bối cảnh phù hợp với món ăn và dựa trên yêu cầu.`
          : `\n- BỐI CẢNH: Hãy tự gợi ý và mô tả ngắn gọn bối cảnh (ví dụ: sân hiên nhà cổ, phòng khách hiện đại, bụi tre đồng quê, quán ăn lề đường...) phù hợp với món ăn.`);

    const dialogueInstruction = (isDialogueEnabled && dialogueInput) ? `\n- LỜI THOẠI NHÂN VẬT (Bắt buộc): Ở Cảnh đầu tiên/Part 1 (từ 0s đến 12s), nhân vật NAM phát biểu/nói câu thoại sau bằng tiếng "dùng phong cách giọng nói gốc của cameo": "${dialogueInput}". Hãy ghi nhận hành động nói này và lời thoại này vào mốc thời gian từ 0s đến 3s ở Timeline Chi Tiết của Part 1.` : '';

    const formatInstruction = generationMode === 'Fixed'
      ? `\n- Hướng dẫn cho Chế độ Ảnh đồ ăn: Vì đây là chế độ tạo ảnh đồ ăn đơn lẻ (không cần kịch bản video chi tiết theo thời gian), bạn TUYỆT ĐỐI không chia mốc thời gian dạng 0-3s, 3-6s,... trong trường "timeline". Thay vào đó, ở mỗi phần (part), hãy viết đúng 1-2 câu miêu tả cực kỳ sinh động, cụ thể và ngập tràn cảm xúc về một hành động ăn uống, gắp đồ ăn độc đáo của nhân vật đối với món ăn này (Ví dụ: "Hành động nhân vật: Đang cầm chiếc đùi gà chiên giòn rụm cắn ngập miệng thịt gà bốc khói, nước sốt bắp óng ánh chảy dài đầy kích thích, gương mặt biểu lộ sự sướng thỏa mãn vô cùng."). Mỗi phần phải mô tả một hành động hoàn toàn khác nhau để tạo sự đa dạng và độc đáo.`
      : `\n- Hướng dẫn cho Chế độ Kịch bản AI: Viết ngắn gọn, xúc tích, tập trung luôn vào hành động của nhân vật đang ăn món ăn và biểu cảm của họ, tránh diễn giải rườm rà nhưng vẫn đầy đủ ý. Bắt buộc chia đều mỗi phần 12s thành 4 mốc thời gian liên tục (mỗi mốc dài đúng 3s): 0-3s, 3s-6s, 6s-9s, 9s-12s (cộng dồn theo thời gian thực của từng part, ví dụ Part 2: 12-15s, 15-18s, 18-21s, 21-24s,...). Hành động của các nhân vật ở tất cả các đoạn từ 3s trở đi (3s-6s, 6s-9s, 9s-12s) đều bắt buộc phải là hoạt động đang ăn món ăn.`;

    let aiParts: any[] = [];
    if (true) {
      try {
        const responseStr = await executeAiWithFallback(apiKeys, activeApiKeyIndex, setActiveApiKeyIndex, async (genAI) => {
          const response = await genAI.models.generateContent({
              model: 'gemini-3.5-flash',
              contents: `Bạn là một đạo diễn video Mukbang chuyên nghiệp.
Hãy tạo kịch bản chi tiết cho ${numPrompts} phần liên tiếp của một video Mukbang (Mỗi phần tương ứng 1 kịch bản kéo dài 12s).
Tức là nếu video tổng cộng 24s sẽ có 2 phần, 36s sẽ có 3 phần.

YÊU CẦU QUAN TRỌNG:
- MỖI LẦN XUẤT PHẢI HOÀN TOÀN MỚI LẠ KHÁC NHAU, SÁNG TẠO, KHÔNG LẶP LẠI BẤT CỨ LỜI VĂN HAY KỊCH BẢN MẶC ĐỊNH NÀO TỪ TRƯỚC. KHÔNG THEO LỐI MÒN.
${formatInstruction}
- ĐẶC BIỆT LƯU Ý CHO PROMPT/PART THỨ 2 TRỞ ĐI: Tập trung toàn bộ nội dung của prompt thứ 2 trở đi vào tính kế thừa và nối tiếp hoàn hảo, liền mạch hành động của prompt liền trước đó. Đảm bảo nhịp điệu ăn uống diễn ra tự nhiên, không bị ngắt quãng hay lặp lại đầu chuỗi hành động.
- TIẾN TRÌNH ĂN UỐNG XUYÊN SUỐT: Các nhân vật bắt đầu ăn từ lúc mâm đồ ăn đầy ắp hoành tráng ở Part 1 (0s-12s) và đồ ăn vơi dần qua từng Part tiếp theo, cho đến khi vơi sạch/hết sạch hoàn toàn đồ ăn ở những giây cuối cùng của kịch bản (ở Part cuối).
- GIỮ NGUYÊN TÊN NHÂN VẬT: Không dịch hay thay đổi tên NAM, NGỌC, THƯ trong bất kỳ ngôn ngữ nào (kể cả Tiếng Anh và Tiếng Trung).
- SỐ LƯỢNG NHÂN VẬT: Có ${numCharacters} nhân vật tham gia là: ${charNamesList.slice(0, numCharacters).join(', ')}. Hãy phân chia hành động ăn uống và tương tác hợp lý giữa họ.
- ĐỒNG NHẤT CẤU TRÚC PROMPT: Timeline của tiếng Anh (en) và tiếng Trung (zh) bắt buộc phải có cấu trúc thời gian và cách phân chia mốc thời gian khớp hoàn toàn, đồng nhất cấu trúc tuyệt đối với tiếng Việt (vi). Không thêm các tiêu đề giải thích rườm rà, các câu kêu gọi hay lời tựa đề vào trường timeline (chỉ bao gồm các mốc thời gian dạng [Start]s - [Start + 3]s:... gọn gàng sạch sẽ hoặc câu mô tả ảnh đơn lập). TUYỆT ĐỐI KHÔNG đặt tên thiết bị/thực phẩm/sản phẩm cụ thể là "${productName}" ở bất cứ đâu trong timeline hay mô tả hành động kịch bản, hãy luôn luôn gọi chung là "sản phẩm" (vi), "product" (en), "product" (zh)... để tên thật của sản phẩm chỉ xuất hiện 1 lần duy nhất ở mục vị trí đặt sản phẩm của người dùng.

Thông số kịch bản:
- Món ăn chủ đạo: ${themeName} ${theme !== 'Custom' ? `(${getFoodDescription(theme).vi})` : ''}
- Cách ăn/Phong cách ăn: ${eatingName} (${eatingDesc})
- Góc quay: ${cameraName}

Các chỉ dẫn bổ sung if any:${outfitInstruction}${settingInstruction}${commerceInstruction}${dialogueInstruction}${extraThemeInstruction}

Hãy tạo kịch bản cho tất cả ${numPrompts} phần và điền đầy đủ thông tin dịch thuật sang 3 ngôn ngữ (vi, en, zh).
Trả về ĐÚNG MỘT MẢNG JSON, không có text dư thừa, không có thẻ markdown như \`\`\`json. Cấu trúc mảng JSON chính xác như sau:
[
  {
    "food": {
      "vi": "Mâm đồ ăn ...",
      "en": "...",
      "zh": "..."
    },
    "timeline": {
      "vi": "[Bắt đầu]s - [Bắt đầu + 3]s: ...\\n[Bắt đầu + 3]s - [Bắt đầu + 6]s: ...[Nhân vật ăn món ăn]...",
      "en": "...",
      "zh": "..."
    },
    "suggestedOutfit": {
      "vi": "Mô tả ngắn gọn trang phục riêng biệt từng người phù hợp chủ đề món ăn (VD: NAM: áo thun đỏ, NGỌC: váy trắng...)",
      "en": "Briefly describe distinct outfit for each person...",
      "zh": "..."
    },
    "suggestedSetting": {
      "vi": "Mô tả bối cảnh ngắn gọn, xúc tích",
      "en": "...",
      "zh": "..."
    },
    "asmrSound": {
      "vi": "Mô tả tiếng ASMR",
      "en": "...",
      "zh": "..."
    },
    "suggestedMood": {
      "vi": "Mô tả cảm xúc và trang phục",
      "en": "...",
      "zh": "..."
    }
  }
]`
          });
          return response.text;
        });
        if (responseStr) {
           aiParts = cleanJson(responseStr);
        }
      } catch (e: any) {
        console.error("AI Generation failed:", e);
        alert("Lỗi khi kết nối AI tạo kịch bản: " + e.message);
        setIsGenerating(false);
        return;
      }
    } else {
      aiParts = Array(numPrompts).fill({
        food: { vi: '...', en: '...', zh: '...' },
        timeline: { vi: '...', en: '...', zh: '...' }
      });
    }

    const promptList: any[] = [];

    for (let i = 0; i < numPrompts; i++) {
        const aiPart = aiParts[i] || aiParts[0]; // fallback safely if length mismatch

        const createPromptForLang = (langKey: "vi" | "en" | "zh") => {
          const lblSetting = { vi: "Bối cảnh", en: "Setting", zh: "背景" }[langKey];
          const lblTime = { vi: "Thời gian", en: "Time", zh: "时间" }[langKey];
          const lblStyle = { vi: "Phong cách", en: "Style", zh: "风格" }[langKey];
          const lblOutfit = { vi: "Trang phục", en: "Outfit", zh: "服装" }[langKey];
          const lblFood = { vi: "Đồ ăn", en: "Food", zh: "食物" }[langKey];
          const lblCamera = { vi: "Góc quay", en: "Camera Angle", zh: "相机角度" }[langKey];
          const lblLight = { vi: "Ánh sáng", en: "Lighting", zh: "光线" }[langKey];
          const lblSound = { vi: "Âm thanh/Cảm giác", en: "Sound/Vibe", zh: "声音/感觉" }[langKey];
          const lblNote = { vi: "Lưu ý", en: "Note", zh: "注意" }[langKey];
          const lblMood = { vi: "Cảm xúc & Cách ăn", en: "Mood & Eating Style", zh: "情感与饮食风格" }[langKey];

          const noTextNote = isDialogueEnabled 
            ? {
                vi: "Không chữ trên màn hình",
                en: "No text on screen",
                zh: "屏幕上无文字"
              }[langKey]
            : {
                vi: "Không chữ trên màn hình, Không thoại",
                en: "No text on screen, No dialogue",
                zh: "屏幕上无文字，无对话"
              }[langKey];

          const timeVal = {
            vi: "Bạn ngày rực rỡ, ánh sáng tràn ngập.",
            en: "Bright daytime, flooded with light.",
            zh: "阳光明媚的白天，光线充足。"
          }[langKey];

          const styleVal = {
            vi: "Cinematic 4K, siêu chân thực, sắc nét đến từng chi tiết.",
            en: "Cinematic 4K, hyper-realistic, sharp details.",
            zh: "电影级 4K，超逼真，细节清晰。"
          }[langKey];

          const outfitStr = outfitMode === 'Cameo'
            ? {
                vi: "Cameo gốc",
                en: "Original Cameo",
                zh: "原生Cameo"
              }[langKey]
            : (generationMode === 'Fixed'
                ? (customOutfit || {
                    vi: "Mỗi nhân vật mặc một bộ đồ thun đơn giản, màu sắc trung tính nhẹ nhàng lịch sự.",
                    en: "Each character wears a simple, neutral-colored polite t-shirt.",
                    zh: "每个角色都穿着简约、中性色调的得体T恤。"
                  }[langKey])
                : (aiPart?.suggestedOutfit?.[langKey] || {
                    vi: "Mô tả trang phục phù hợp của AI.",
                    en: "Suggested outfit details from AI.",
                    zh: "AI建议的服装详情。"
                  }[langKey])
              );

          const settingVal = settingMode === 'Cameo'
            ? {
                vi: "Giữ nguyên bối cảnh gốc, môi trường gốc, background gốc, không thay đổi không gian, sử dụng bối cảnh gốc từ cameo",
                en: "Keep the original setting, original environment, original background, do not change the space, use the original setting from the cameo",
                zh: "保持原始场景，原始环境，原始背景，不改变空间，使用Cameo的原始场景"
              }[langKey]
            : (generationMode === 'Fixed'
                ? (customSetting || {
                    vi: "Phòng ăn ấm cúng phong cách tối giản, hậu cảnh gọn gàng sạch sẽ.",
                    en: "Cozy minimalist dining room, neat and clean background.",
                    zh: "温馨简约的餐厅，背景整洁干净。"
                  }[langKey])
                : (aiPart?.suggestedSetting?.[langKey] || {
                    vi: "Bối cảnh phù hợp.",
                    en: "Suggested setting.",
                    zh: "AI建议的背景。"
                  }[langKey])
              );

          const lightVal = {
            vi: "Ánh sáng studio chuyên nghiệp, tôn vinh độ bóng bẩy tươi tắn của đồ ăn.",
            en: "Professional studio lighting, accentuating the fresh glossiness of the food.",
            zh: "专业摄影棚光线，衬托出食物饱满鲜亮的光泽。"
          }[langKey];

          const soundVal = (generationMode !== 'Fixed' && aiPart?.asmrSound?.[langKey])
            ? aiPart.asmrSound[langKey]
            : {
                vi: "Tiếng nhai giòn giã, nhóp nhép bộc lộ rõ vị ngon ASMR.",
                en: "Crunchy chewing, smacking sound clearly showcasing ASMR deliciousness.",
                zh: "清脆的咀嚼声和咂嘴声，清晰展现 ASMR 美味。"
              }[langKey];

          const cameraVal = {
            vi: `Góc máy chính diện cận cảnh (Close-up) tập trung vào mâm đồ ăn đầy ắp khổng lồ, thỉnh thoảng lia nhẹ sang biểu cảm nhân vật ăn uống sảng khoái vươn tới gắp đồ ăn, mâm thức ăn luôn ở tiền cảnh cực kỳ đầy ắp nhiều.`,
            en: `Front-facing close-up shot focused on the giant, overflowing food platter, occasionally panning to characters expressing pure eating pleasure while reaching for food, platter always kept extremely full and abundant in the foreground.`,
            zh: `正面特写镜头聚焦于塞满食物的巨型餐盘，偶尔移向享受美食的角色，餐盘在前景中始终显得极其丰盛、堆满食物。`
          }[langKey] || "";

          const foodStr = aiPart?.food?.[langKey] || '...';
          let timelineContent = aiPart?.timeline?.[langKey] || '...';

          const selectedEatingStyleObj = eatingStyles.find(es => es.id === eatingStyle);
          const moodWithEating = (generationMode !== 'Fixed' && aiPart?.suggestedMood?.[langKey])
            ? aiPart.suggestedMood[langKey]
            : {
                vi: `Hào hứng, thèm thuồng, mắt sáng rực. Cách ăn: ${selectedEatingStyleObj?.descriptions.vi}`,
                en: `Excited, craving, eyes glowing. Eating style: ${selectedEatingStyleObj?.descriptions.en}`,
                zh: `兴奋，渴望，眼神放光。饮食风格: ${selectedEatingStyleObj?.descriptions.zh}`
              }[langKey];

          // Construct final prompt with all labels in order
          let finalPrompt = '';
          if (i === 0) {
            if (generationMode === 'Fixed') {
              finalPrompt = `${lblSetting}: ${settingVal}\n`;
              finalPrompt += `${lblOutfit}: ${outfitStr}\n`;
              finalPrompt += `${lblMood}: ${moodWithEating}\n`;
              finalPrompt += `${lblCamera}: ${cameraVal}`;
            } else {
              finalPrompt = `${lblSetting}: ${settingVal}\n`;
              finalPrompt += `${lblTime}: ${timeVal}\n`;
              finalPrompt += `${lblStyle}: ${styleVal}\n`;
              finalPrompt += `${lblOutfit}: ${outfitStr}\n`;
              finalPrompt += `${lblFood}: ${foodStr}\n`;
              finalPrompt += `${lblMood}: ${moodWithEating}\n`;
              finalPrompt += `${lblCamera}: ${cameraVal}\n`;
              finalPrompt += `${lblSound}: ${soundVal}`;
            }

            if (isCommerceMode) {
              const productDetails = {
                vi: `[VỊ TRÍ ĐẶT SẢN PHẨM]: "${productName}" đặt cố định 1 vị trí cạnh đồ ăn Giữ nguyên ngoại hình sản phẩm. Giữ nguyên màu sắc sản phẩm. Giữ nguyên kích thước sản phẩm. Giữ nguyên logo sản phẩm. Không thay đổi thiết kế Không thay đổi cấu trúc sản phẩm. Tạo đúng theo ảnh sản phẩm tải lên.`,
                en: `[PRODUCT PLACEMENT]: "${productName}" is placed in a fixed position next to the food. Keep original appearance. Keep original color. Keep original size. Keep original logo. Do not change design. Do not change structure. Create exactly according to the uploaded image.`,
                zh: `[产品摆放位置]: "${productName}" 固定放在食物旁边。保持原始外观。保持原始颜色。保持原始尺寸。保持原始标识。不要改变设计。不要改变结构。完全按照上传的图片制作。`
              }[langKey];

              finalPrompt += `\n${productDetails}\n`;
            }

            finalPrompt += `\n\n${timelineContent}\n\n${lblNote}: ${noTextNote}`;
          } else {
            // From prompt 2 onwards, keep ONLY Timeline Chi Tiết and Note (Lưu ý)
            if (isCommerceMode) {
              const productRepeat = {
                vi: "[VỊ TRÍ ĐẶT SẢN PHẨM]: Giữ nguyên ngoại hình sản phẩm. Giữ nguyên màu sắc sản phẩm. Giữ nguyên kích thước sản phẩm. Giữ nguyên logo sản phẩm. Không thay đổi thiết kế Không thay đổi cấu trúc sản phẩm. Tạo đúng theo ảnh sản phẩm trước đó.",
                en: "[PRODUCT PLACEMENT]: Keep the product appearance unchanged. Keep the product color unchanged. Keep the product size unchanged. Keep the product logo unchanged. Do not change the design. Do not change the product structure. Create exactly according to the previous product image.",
                zh: "[产品摆放位置]: 保持产品外观不变。保持产品颜色不变。保持产品尺寸不变。保持产品标识不变。不要改变设计。不要改变产品结构。完全按照之前的产品图片制作。"
              }[langKey];
              finalPrompt = `${productRepeat}\n\n${timelineContent}\n\n${lblNote}: ${noTextNote}`;
            } else {
              finalPrompt = `${timelineContent}\n\n${lblNote}: ${noTextNote}`;
            }
          }

          return cleanUnwantedPrefixes(finalPrompt);
        };

        promptList.push({
          id: sessionSeed + i,
          index: i + 1,
          vi: createPromptForLang('vi'),
          en: createPromptForLang('en'),
          zh: createPromptForLang('zh')
        });
    }

    setGeneratedPrompts(promptList);
    setIsGenerating(false);
  };

  const copyToClipboard = (text: string, key: string) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const downloadAllPrompts = () => {
    if (!generatedPrompts) return;
    
    let content = "=== CHUỖI PROMPT MUKBANG ===\n\n";
    generatedPrompts.forEach((prompt, idx) => {
      content += `PART ${idx + 1}\n`;
      content += `--------------------------\n`;
      content += `[TIẾNG VIỆT]\n${prompt.vi}\n\n`;
      content += `[ENGLISH]\n${prompt.en}\n\n`;
      content += `[CHINESE]\n${prompt.zh}\n\n`;
      content += `==========================\n\n`;
    });

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mukbang_prompts_${new Date().getTime()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const validCredentials = {
      "0981028794": "6789",
      "0395080698": "123456",
      "0389467268": "123456",
      "0342596096": "123456",
      "0386434509": "123456",
      "+420702009109": "123456",
      "HV6": "123456",
      "HV7": "123456",
      "HV8": "123456",
      "HV9": "123456",
      "HV10": "123456"
    };

    if (validCredentials[loginUsername as keyof typeof validCredentials] === loginPassword) {
      setIsAuthenticated(true);
      const now = Date.now();
      localStorage.setItem('mukbangAppAuth', 'true');
      localStorage.setItem('mukbangAppAuthTime', now.toString());
      setLoginTime(now);
      setLoginError('');
    } else {
      setLoginError('Tên đăng nhập hoặc mật khẩu không đúng');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center p-4 font-sans">
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-300">
          <div className="flex flex-col items-center gap-3 mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg transform rotate-3">
              <Key size={32} className="text-white" />
            </div>
            <h2 className="text-2xl font-black uppercase text-center mt-2 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Đăng nhập hệ thống</h2>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-neutral-400 uppercase ml-1">Tên đăng nhập</label>
              <input
                type="text"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập"
                className="w-full bg-neutral-950 border border-neutral-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-purple-500 transition-all text-sm"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-neutral-400 uppercase ml-1">Mật khẩu</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full bg-neutral-950 border border-neutral-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-purple-500 transition-all text-sm"
                required
              />
            </div>

            {loginError && (
              <p className="text-red-400 text-sm text-center font-medium bg-red-900/20 py-2 rounded-lg">{loginError}</p>
            )}

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg active:scale-95 mt-4"
            >
              Đăng nhập
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-neutral-800 text-center">
            <p className="text-sm text-neutral-400 leading-relaxed">
              Liên hệ Admin Nam <br/><span className="text-purple-400 font-bold text-base">0981028794</span> để được cấp mật khẩu
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-4 font-sans flex flex-col items-center pb-32">
      {/* Top Bar: Auth Timer & Controls */}
      <div className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-3 pt-2 pb-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              setIsAuthenticated(false);
              setLoginTime(null);
              localStorage.removeItem('mukbangAppAuth');
              localStorage.removeItem('mukbangAppAuthTime');
            }}
            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white flex items-center transition-colors"
          >
            Đăng xuất
          </button>
          
          <button 
            onClick={() => setShowApiKeyModal(true)}
            className="text-xs font-bold text-neutral-500 hover:text-orange-400 flex items-center gap-1 transition-colors"
          >
            <Key size={12} /> Cấu hình API ({apiKeys.length} keys)
          </button>
        </div>

        {remainingTime && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-full py-1.5 px-3 flex items-center gap-2">
            <Clock size={12} className="text-purple-400" />
            <div className="flex flex-col">
              <span className="text-[8px] font-bold text-neutral-500 uppercase leading-none">Hết hạn sau</span>
              <span className="text-xs font-black text-white font-mono leading-none mt-0.5">{remainingTime}</span>
            </div>
          </div>
        )}
      </div>


      {/* API Key Modal */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="flex items-center gap-3 mb-4 text-orange-500">
              <Key size={24} />
              <h2 className="text-xl font-black uppercase">Cấu hình API Key (AI)</h2>
            </div>
            <p className="text-sm text-neutral-400 mb-4 leading-relaxed">
              Vui lòng nhập danh sách API Key của Google Gemini để sử dụng tính năng tạo và dịch tự động. 
              Mỗi API Key nằm trên 1 dòng. Hệ thống sẽ tự động dùng luân phiên nếu có key bị lỗi hoặc hết hạn.
            </p>
            <textarea
              value={tempApiKeysInput}
              onChange={(e) => setTempApiKeysInput(e.target.value)}
              placeholder={`AIzaSy...\nAIzaSy...\nAIzaSy...`}
              className="w-full h-32 bg-black border border-neutral-800 rounded-xl p-4 text-xs font-mono text-neutral-300 mb-4 focus:outline-none focus:border-orange-600 transition-colors"
            ></textarea>
            <div className="flex flex-col gap-3">
              <button
                onClick={handleSaveApiKeys}
                className="w-full py-3 bg-gradient-to-r from-orange-600 to-red-600 rounded-xl font-bold text-white hover:opacity-90 active:scale-95 transition-all"
              >
                Lưu Danh Sách API Key
              </button>
              <a 
                href="https://aistudio.google.com/api-keys" 
                target="_blank" 
                rel="noreferrer" 
                className="text-xs text-center text-blue-400 hover:text-blue-300 underline underline-offset-2 flex items-center justify-center gap-1"
              >
                <Link size={12} /> HD lấy API KEY MIỄN PHÍ : https://aistudio.google.com/api-keys
              </a>
              {apiKeys.length > 0 && (
                <button
                  onClick={() => setShowApiKeyModal(false)}
                  className="w-full py-2 mt-2 bg-neutral-800 rounded-xl font-semibold text-neutral-400 hover:text-white transition-colors"
                >
                  Đóng
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cấu hình API removed from here */}
      <div className="w-full max-w-2xl mb-8 mt-4 text-center">
        <h1 className="text-4xl font-black tracking-tighter bg-gradient-to-r from-orange-600 via-red-500 to-yellow-500 bg-clip-text text-transparent flex items-center justify-center gap-2 uppercase">
          <Utensils className="text-red-500" /> Nam Mukbang Pro
        </h1>
        <p className="text-neutral-400 mt-2 text-sm font-medium italic">"Mâm đồ ăn hoành tráng - Timeline logic từng Part"</p>
      </div>

      <div className="w-full max-w-2xl space-y-4">

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-orange-400 text-[10px] font-black uppercase">
              <Users size={12} /> Thành viên
            </div>
            <div className="flex gap-1">
              {[1, 2, 3].map(num => (
                <button key={num} onClick={() => setNumCharacters(num)} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${numCharacters === num ? 'bg-orange-600 text-white shadow-md' : 'bg-neutral-800 text-neutral-500'}`}>
                  {num} Người
                </button>
              ))}
            </div>
          </div>

          <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-purple-400 text-[10px] font-black uppercase">
              <Shirt size={12} /> Thời trang
            </div>
            <div className="flex gap-1 mb-3">
              <button onClick={() => setOutfitMode('Cameo')} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${outfitMode === 'Cameo' ? 'bg-purple-600 text-white shadow-md' : 'bg-neutral-800 text-neutral-500'}`}>Cameo</button>
              <button onClick={() => setOutfitMode('Random')} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${outfitMode === 'Random' ? 'bg-purple-600 text-white shadow-md' : 'bg-neutral-800 text-neutral-500'}`}>Ngẫu nhiên</button>
            </div>
            {outfitMode === 'Random' && (
              <div className="animate-in fade-in zoom-in duration-300">
                <input
                  type="text"
                  placeholder="Mô tả trang phục (gợi ý cho AI)..."
                  value={customOutfit}
                  onChange={(e) => setCustomOutfit(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-purple-600 transition-all text-[10px] font-medium"
                />
              </div>
            )}
          </div>

          <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-emerald-400 text-[10px] font-black uppercase">
              <MonitorPlay size={12} /> Bối cảnh
            </div>
            <div className="flex gap-1 mb-3">
              <button onClick={() => setSettingMode('Cameo')} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${settingMode === 'Cameo' ? 'bg-emerald-600 text-white shadow-md' : 'bg-neutral-800 text-neutral-500'}`}>Cameo gốc</button>
              <button onClick={() => setSettingMode('Theme')} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${settingMode === 'Theme' ? 'bg-emerald-600 text-white shadow-md' : 'bg-neutral-800 text-neutral-500'}`}>Tùy chọn</button>
            </div>
            {settingMode === 'Theme' && (
              <div className="animate-in fade-in zoom-in duration-300">
                <input
                  type="text"
                  placeholder="Mô tả bối cảnh (gợi ý cho AI)..."
                  value={customSetting}
                  onChange={(e) => setCustomSetting(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-emerald-600 transition-all text-[10px] font-medium"
                />
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-blue-400 text-[10px] font-black uppercase">
              <Clock size={12} /> Tổng thời gian (12s/part)
            </div>
            <div className="flex items-center justify-between bg-neutral-800 rounded-lg p-1">
              <button onClick={() => handleDurationChange('minus')} className="p-2 hover:text-white transition-colors"><ChevronDown size={16}/></button>
              <span className="font-black text-sm">{duration}s</span>
              <button onClick={() => handleDurationChange('plus')} className="p-2 hover:text-white transition-colors"><ChevronUp size={16}/></button>
            </div>
          </div>

          {generationMode !== 'Fixed' && (
            <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
              <div className="flex items-center gap-2 mb-3 text-red-500 text-[10px] font-black uppercase">
                <Star size={12} /> Chủ đề
              </div>
              <select value={theme} onChange={(e) => handleThemeChange(e.target.value)} className="w-full bg-neutral-800 text-white p-2 rounded-lg border-none text-[10px] font-bold h-[34px] focus:ring-0 mb-3">
                {Array.from(new Set(themes.map(t => t.category))).map(category => (
                  <optgroup key={category} label={category} className="bg-neutral-900 text-neutral-400 font-bold">
                    {themes.filter(t => t.category === category).map(t => (
                      <option key={t.id} value={t.id} className="text-white bg-neutral-800 font-medium">
                        {t.icon} {t.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {theme === 'Custom' && (
                <div className="animate-in fade-in zoom-in duration-300">
                  <input
                    type="text"
                    placeholder="Nhập món ăn tùy chọn..."
                    value={customFood}
                    onChange={(e) => setCustomFood(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg py-2 px-3 text-white focus:outline-none focus:border-orange-600 transition-all text-xs font-medium"
                  />
                </div>
              )}
            </div>
          )}

          <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-yellow-400 text-[10px] font-black uppercase">
              <Flame size={12} /> Cách ăn
            </div>
            <select value={eatingStyle} onChange={(e) => setEatingStyle(e.target.value)} className="w-full bg-neutral-800 text-white p-2 rounded-lg border-none text-[10px] font-bold h-[34px] focus:ring-0">
              {eatingStyles.map(es => (
                <option key={es.id} value={es.id}>{es.icon} {es.name}</option>
              ))}
            </select>
          </div>

          <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-emerald-400 text-[10px] font-black uppercase">
              <Camera size={12} /> Kiểu máy quay
            </div>
            <select value={cameraStyle} onChange={(e) => setCameraStyle(e.target.value)} className="w-full bg-neutral-800 text-white p-2 rounded-lg border-none text-[10px] font-bold h-[34px] focus:ring-0">
              {cameraStyles.map(c => (
                <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
            </select>
          </div>

          <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-pink-400 text-[10px] font-black uppercase">
              <Sparkles size={12} /> Chế độ Prompt
            </div>
            <div className="flex gap-1">
              <button onClick={() => setGenerationMode('Detailed')} className={`flex-1 py-2 rounded-lg font-bold text-[9px] transition-all ${generationMode === 'Detailed' ? 'bg-pink-600 text-white shadow-md' : 'bg-neutral-800 text-neutral-500'}`}>Kịch bản AI</button>
              <button onClick={() => { setGenerationMode('Fixed'); setIsCommerceMode(false); }} className={`flex-1 py-2 rounded-lg font-bold text-[9px] transition-all ${generationMode === 'Fixed' ? 'bg-pink-600 text-white shadow-md' : 'bg-neutral-800 text-neutral-500'}`}>Ảnh đồ ăn</button>
            </div>
          </div>
        </div>

        {generationMode !== 'Fixed' && (
          <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg col-span-1 md:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-pink-400 text-[10px] font-black uppercase">
                <ShoppingBag size={12} /> Bán Hàng / Tài Trợ (Kèm Ảnh Tham Chiếu)
              </div>
              <button
                onClick={() => setIsCommerceMode(!isCommerceMode)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  isCommerceMode ? 'bg-pink-600' : 'bg-neutral-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isCommerceMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            
            {isCommerceMode && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300 mt-4 space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase ml-1">Tên sản phẩm</label>
                  <input
                    type="text"
                    placeholder="Nhập tên sản phẩm (VD: Bia sâm panh X...)"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-2 px-4 text-white focus:outline-none focus:border-pink-500 transition-all text-xs"
                  />
                  <p className="text-[9px] text-neutral-500 ml-1 mt-1">* Sản phẩm được mặc định đặt cạnh đồ ăn và hiển thị rõ thông tin.</p>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-cyan-400 text-[10px] font-black uppercase">
              <Coffee size={12} fill="currentColor" /> Lời thoại nhân vật (Cảnh đầu tiên)
            </div>
            <button
              onClick={() => setIsDialogueEnabled(!isDialogueEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isDialogueEnabled ? 'bg-cyan-500' : 'bg-neutral-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isDialogueEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          {isDialogueEnabled && (
            <div className="space-y-2">
              <input
                type="text"
                placeholder='Nhập câu thoại nhân vật NAM nói ở cảnh đầu... (VD: "Chào các bạn, hôm nay mình ăn...")'
                value={dialogueInput}
                onChange={(e) => setDialogueInput(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-700 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-cyan-500 transition-all text-xs font-semibold"
              />
              <p className="text-[9px] text-neutral-400 font-medium italic leading-relaxed">
                * Lời thoại này sẽ được đưa vào phần kịch bản nói (Prompt nói) ở cảnh đầu tiên (Part 1). Nhân vật sẽ được yêu cầu nói bằng giọng tiếng gốc của cameo ("dùng phong cách giọng nói gốc của cameo").
              </p>
            </div>
          )}
        </div>

        <button
          onClick={generatePrompts}
          disabled={isGenerating || (theme === 'Custom' && !customFood)}
          className="w-full py-4 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-2xl font-black text-lg hover:shadow-xl transition-all flex items-center justify-center gap-3 active:scale-[0.95] disabled:opacity-50"
        >
          {isGenerating ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div> : <><Zap size={22} fill="currentColor" /> XUẤT CHUỖI PROMPT MUKBANG</>}
        </button>

        {generatedPrompts && (
          <div className="space-y-10 mt-8 pb-48">
            <div className="flex justify-center">
              <button
                onClick={downloadAllPrompts}
                className="flex items-center gap-2 px-6 py-3 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl border border-neutral-700 shadow-xl transition-all font-bold active:scale-95"
              >
                <Download size={18} className="text-blue-500" /> TẢI XUỐNG TẤT CẢ PROMPT (.txt)
              </button>
            </div>

            {generatedPrompts.map((prompt, pIdx) => (
              <div key={prompt.id} className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-4">
                   <div className="flex items-center gap-2 px-3 py-1 bg-neutral-900 border border-neutral-800 rounded-full text-[10px] font-black text-neutral-400">
                      {pIdx % 3 === 0 ? 'BẮT ĐẦU ĂN' : pIdx % 3 === 1 ? 'ĐANG ĂN NGON' : 'THƯỞNG THỨC & UỐNG'}
                   </div>
                   <div className="text-[10px] font-black text-neutral-600 uppercase tracking-widest">
                     Video Part {prompt.index}
                   </div>
                </div>

                <div className="space-y-4">
                  {[
                    { lang: 'vi', label: 'TIẾNG VIỆT', content: prompt.vi, color: 'border-blue-500/20' },
                    { lang: 'en', label: 'ENGLISH', content: prompt.en, color: 'border-emerald-500/20' },
                    { lang: 'zh', label: 'CHINESE', content: prompt.zh, color: 'border-amber-500/20' }
                  ].map((item) => {
                    const uniqueKey = `${prompt.id}-${item.lang}`;
                    return (
                      <div key={item.lang} className={`bg-neutral-900/60 rounded-2xl border ${item.color} overflow-hidden`}>
                        <div className="bg-neutral-800/40 px-4 py-2 flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-black tracking-tighter text-neutral-400">{item.label}</span>
                            {item.lang === 'vi' && (
                              <button 
                                onClick={() => handleSyncPrompt(prompt.id)}
                                disabled={syncingPromptId === prompt.id}
                                className="flex items-center gap-1 px-2 py-1 bg-orange-600/80 hover:bg-orange-500 text-white text-[9px] font-bold rounded-md transition-all active:scale-95 disabled:opacity-50"
                              >
                                {syncingPromptId === prompt.id ? <div className="animate-spin h-3 w-3 border-b-2 border-white rounded-full"></div> : <RefreshCw size={10} />}
                                ĐỒNG BỘ
                              </button>
                            )}
                          </div>
                          <button 
                            onClick={() => copyToClipboard(item.content, uniqueKey)}
                            className={`flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-md transition-all ${
                                copiedKey === uniqueKey ? 'text-green-500' : 'text-neutral-500 hover:text-white'
                            }`}
                          >
                            {copiedKey === uniqueKey ? <Check size={10} /> : <Copy size={10} />} {copiedKey === uniqueKey ? 'COPIED' : 'COPY'}
                          </button>
                        </div>
                        <div className="p-4">
                          {item.lang === 'vi' ? (
                            <textarea
                              ref={(el) => {
                                if (el) {
                                  el.style.height = 'auto';
                                  el.style.height = el.scrollHeight + 'px';
                                }
                              }}
                              value={item.content}
                              onChange={(e) => {
                                setGeneratedPrompts(prev => prev?.map(p => 
                                  p.id === prompt.id ? { ...p, vi: e.target.value } : p
                                ) || null);
                              }}
                              className="w-full bg-transparent text-[11px] md:text-xs leading-relaxed text-neutral-300 whitespace-pre-wrap font-sans border-none focus:ring-0 resize-none overflow-hidden outline-none"
                            />
                          ) : (
                            <pre className="text-[11px] md:text-xs leading-relaxed text-neutral-300 whitespace-pre-wrap font-sans">
                              {item.content}
                            </pre>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-neutral-900/90 backdrop-blur-md border-t border-red-500/30 p-4 text-center shadow-[0_-10px_30px_rgba(239,68,68,0.05)]">
          <p className="text-sm font-black text-white uppercase tracking-wider">
            Hỗ trợ liên hệ <span className="text-red-500 text-base">Nam 0981028794</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default App;
