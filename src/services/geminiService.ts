import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function suggestTitle(content: string): Promise<string> {
  if (!content || content.length < 10) return "Yeni Not";
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Aşağıdaki not içeriği için kısa, dikkat çekici ve anlamlı bir başlık öner. Sadece başlığı yaz, tırnak işareti veya açıklama ekleme.
      
      Not içeriği:
      ${content.substring(0, 500)}`,
    });
    
    return response.text?.trim() || "Yeni Not";
  } catch (error) {
    console.error("AI Title suggestion failed:", error);
    return "Yeni Not";
  }
}

export async function summarizeNote(content: string): Promise<string> {
  if (!content || content.length < 50) return content;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Aşağıdaki notu 2-3 cümle ile özetle. Maddeler kullanabilirsin.
      
      Not içeriği:
      ${content}`,
    });
    
    return response.text?.trim() || content;
  } catch (error) {
    console.error("AI Summarization failed:", error);
    return content;
  }
}
