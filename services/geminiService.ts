import { GoogleGenAI } from "@google/genai";

// Helper to safely get env vars without crashing
const getEnv = (key: string) => {
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta?.env?.[key]) {
      // @ts-ignore
      return import.meta.env[key];
    }
    // @ts-ignore
    if (typeof process !== 'undefined' && process?.env?.[key]) {
      // @ts-ignore
      return process.env[key];
    }
  } catch (e) {
    console.warn('Env access error:', e);
  }
  return undefined;
};

export const editMedicalImage = async (base64Image: string, prompt: string) => {
  try {
    // Access API Key via helper
    const apiKey = getEnv('VITE_GEMINI_API_KEY');
    
    if (!apiKey) {
      throw new Error("Gemini API Key is missing. Please set VITE_GEMINI_API_KEY in your environment variables.");
    }

    const ai = new GoogleGenAI({ apiKey });
    
    // Using gemini-2.5-flash-image for image generation/editing tasks
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image.split(',')[1], // Remove prefix
              mimeType: 'image/jpeg',
            },
          },
          {
            text: `As a medical image assistant, please process this lab sample/report image: ${prompt}. If the user asks for a filter or change, generate the edited image.`,
          },
        ],
      },
    });

    let generatedImageUrl = null;
    let responseText = "";

    // Correctly handle candidates and parts to extract text or image results
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          generatedImageUrl = `data:image/png;base64,${part.inlineData.data}`;
        } else if (part.text) {
          responseText = part.text;
        }
      }
    } else {
      responseText = response.text || "";
    }

    return { success: true, imageUrl: generatedImageUrl, text: responseText };
  } catch (error) {
    console.error("Gemini Error:", error);
    return { success: false, error: String(error) };
  }
};