
import { GoogleGenAI } from "@google/genai";

/**
 * Generates a text response from Gemini AI.
 * Uses gemini-3-flash-preview for high performance and search grounding support.
 */
export const generateChatResponse = async (prompt: string): Promise<{ text: string; sources?: any[] }> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    return { text: "AI Configuration Error: Please set the API_KEY in your project environment variables (Vercel Settings)." };
  }

  const ai = new GoogleGenAI({ apiKey });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "You are ChatFly AI, a friendly and intelligent assistant. Provide helpful, concise, and professional responses. Use a conversational tone and formatting where appropriate.",
        tools: [{ googleSearch: {} }]
      }
    });

    const text = response.text || "I'm sorry, I couldn't process that request right now.";
    
    // Extract grounding sources from Google Search tool
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.filter(chunk => chunk.web)
      .map(chunk => ({
        web: {
          uri: chunk.web?.uri || "",
          title: chunk.web?.title || "Source"
        }
      })) || [];

    return { text, sources };

  } catch (error: any) {
    console.error("Gemini Chat Error:", error);
    return { text: `AI Error: ${error.message || "The AI service is currently unavailable. Please check your API key and connection."}` };
  }
};

/**
 * Generates an AI image using Gemini 2.5 Flash Image.
 */
export const generateAIImage = async (prompt: string): Promise<string | null> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: prompt,
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (err) {
    console.error("Gemini Image Generation Error:", err);
    return null;
  }
};
