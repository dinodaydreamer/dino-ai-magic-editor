import { GoogleGenAI } from "@google/genai";
import { UploadedImage, OutputSettings } from "../types";

// NEW: Validate API Key
export const checkApiKeyValidity = async (apiKey: string): Promise<boolean> => {
  if (!apiKey || apiKey.length < 10) return false;
  try {
    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
    // Lightweight call to check if key is valid for the basic model
    await ai.models.get({ model: 'gemini-2.5-flash' });
    return true;
  } catch (e) {
    // console.warn("API Key Validation Failed:", e);
    return false;
  }
};

export const generateEditedImage = async (
  apiKey: string,
  images: UploadedImage[],
  prompt: string,
  settings?: OutputSettings
): Promise<string> => {
  try {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) throw new Error("Vui lòng nhập API Key.");
    if (images.length === 0) throw new Error("Vui lòng tải lên ít nhất một ảnh.");

    const ai = new GoogleGenAI({ apiKey: trimmedKey });

    // 1. Determine Model
    // Use 'gemini-2.5-flash-image' for standard tasks and 'gemini-3-pro-image-preview' for Pro/HD
    const modelName = settings?.model === 'pro' 
      ? 'gemini-3-pro-image-preview' 
      : 'gemini-2.5-flash-image';

    console.log(`Using Model: ${modelName}, Ratio: ${settings?.ratio || 'Default'}, Res: ${settings?.resolution || 'Default'}`);

    // 2. Construct Parts
    const parts: any[] = [];

    // Add images to parts
    images.forEach((img) => {
      parts.push({
        inlineData: {
          data: img.base64,
          mimeType: img.mimeType,
        },
      });
    });

    // Add text prompt to parts
    parts.push({
      text: prompt,
    });

    // 3. Construct Config
    const imageConfig: any = {};
    
    // Handle Aspect Ratio
    // 'original' means we do NOT send aspect ratio param, letting model preserve or default.
    if (settings?.ratio && settings.ratio !== 'original') {
      imageConfig.aspectRatio = settings.ratio;
    }

    // Handle Pro specific resolution 
    if (settings?.model === 'pro' && settings?.resolution) {
       imageConfig.imageSize = settings.resolution; // '1K', '2K', or '4K'
    }

    const makeRequest = async () => {
        return await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: parts,
            }
          ],
          config: {
            responseModalities: ['IMAGE' as any], // Use string literal to avoid Enum import issues
            imageConfig: Object.keys(imageConfig).length > 0 ? imageConfig : undefined,
          },
        });
    };

    let response;
    try {
        response = await makeRequest();
    } catch (e: any) {
        // Retry once for 500 errors which can be transient
        if (e.code === 500 || e.status === 500 || e.message?.includes('internal error')) {
             console.warn("Internal Error (500) detected. Retrying request...");
             await new Promise(r => setTimeout(r, 1000)); // Wait 1s
             response = await makeRequest();
        } else {
            throw e;
        }
    }

    // Extract the image from the response
    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("Không nhận được phản hồi từ mô hình.");
    }

    const contentParts = candidates[0].content?.parts;
    if (!contentParts) {
        throw new Error("Không có dữ liệu hình ảnh được tạo ra.");
    }

    let base64ImageBytes: string | null = null;

    for (const part of contentParts) {
      if (part.inlineData) {
        base64ImageBytes = part.inlineData.data;
        break; 
      }
    }

    if (!base64ImageBytes) {
      throw new Error("Không tìm thấy dữ liệu hình ảnh trong phản hồi.");
    }

    return `data:image/png;base64,${base64ImageBytes}`;

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    
    // Handle Permission Denied (403) specifically
    if (error.message?.includes('permission denied') || error.message?.includes('403') || error.status === 403 || error.code === 403) {
       const isPro = settings?.model === 'pro';
       let msg = "⛔ Lỗi Quyền Truy Cập (403): ";
       if (isPro) {
         msg += "Model 'PRO' (Gemini 3) yêu cầu tài khoản/Project được cấp quyền đặc biệt. Vui lòng thử chuyển về chế độ 'Nano Banana' (Flash).";
       } else {
         msg += "API Key không hợp lệ hoặc Project của bạn chưa bật Generative AI API. Hãy kiểm tra lại Key trong Google AI Studio.";
       }
       throw new Error(msg);
    }
    
    if (error.code === 500 || error.status === 500) {
        throw new Error("🔥 Lỗi Máy Chủ (500): Hệ thống đang bận. Vui lòng thử lại sau vài giây.");
    }
    
    throw new Error(error.message || "Đã xảy ra lỗi khi xử lý hình ảnh.");
  }
};

// Function to analyze an image and generate a style prompt
export const describeImageStyle = async (apiKey: string, image: UploadedImage): Promise<string> => {
  try {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) throw new Error("Vui lòng nhập API Key.");
    
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    
    // Using gemini-2.5-flash for text analysis
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                data: image.base64,
                mimeType: image.mimeType,
              },
            },
            {
              text: "Analyze this image and write a highly detailed image generation prompt. Focus STRICTLY on the visual style, lighting, composition, clothing style, background environment, and artistic medium. \n\nCRITICAL: Do NOT describe the specific person's identity. Only describe the 'Vibe', 'Style', and 'Setting'. \n\nOutput ONLY the prompt description.",
            },
          ]
        }
      ],
    });

    const text = response.text;
    if (!text) {
      throw new Error("Không thể phân tích được nội dung ảnh.");
    }
    return text;
  } catch (error: any) {
    console.error("Style Analysis Error:", error);
    if (error.status === 403) throw new Error("Lỗi 403: API Key không có quyền sử dụng Gemini Flash.");
    throw new Error("Đã xảy ra lỗi khi phân tích ảnh concept.");
  }
};

// NEW: Function to specifically analyze background for recomposition
export const analyzeBackgroundContent = async (apiKey: string, image: UploadedImage): Promise<string> => {
  try {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) throw new Error("Vui lòng nhập API Key.");
    
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    
    // Using gemini-2.5-flash for detailed scene analysis
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                data: image.base64,
                mimeType: image.mimeType,
              },
            },
            {
              text: `Analyze this image to use as a background reference for a photo composite. 
              Describe in EXTREME DETAIL for an image generator:
              1. The Scene Architecture & Geometry (Perspective, depth, vanishing points).
              2. The Lighting Conditions (Direction of key light, sun position, color temperature, hard or soft shadows).
              3. The Environment details (Trees, buildings, furniture, materials, textures).
              4. The Atmosphere (Time of day, weather, mood, haze).
              
              Output a dense, descriptive paragraph that would recreate this exact environment perfectly.`,
            },
          ]
        }
      ],
    });

    const text = response.text;
    if (!text) {
      throw new Error("Không thể phân tích được ảnh nền.");
    }
    return text;
  } catch (error: any) {
    console.error("Background Analysis Error:", error);
    if (error.status === 403) throw new Error("Lỗi 403: API Key không có quyền sử dụng Gemini Flash.");
    throw new Error("Đã xảy ra lỗi khi phân tích ảnh nền.");
  }
};

// NEW: Function to specifically analyze image for refinement
export const analyzeImageForRefine = async (apiKey: string, image: UploadedImage): Promise<string> => {
     // This is just a placeholder if we need text analysis for refine, 
     // but current refine logic uses just prompt. Keeping it for future use.
     return "";
};

// Helper to convert File to Base64 string (without header)
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data:image/xxx;base64, prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
};
