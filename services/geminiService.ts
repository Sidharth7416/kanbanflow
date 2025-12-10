import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY;
// Initialize safely - if no key is present, functions will handle gracefully or return null
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const generateTaskDescription = async (title: string, currentDesc?: string): Promise<string> => {
  if (!ai) {
    console.warn("Gemini API Key is missing.");
    return "AI assistance unavailable. Please configure API_KEY.";
  }

  try {
    const prompt = `
      Write a concise, professional, and actionable task description for a task titled "${title}".
      ${currentDesc ? `Enhance this existing description: "${currentDesc}"` : ''}
      Keep it under 3 sentences. Focus on acceptance criteria or definition of done.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "";
  } catch (error) {
    console.error("Error generating task description:", error);
    return "Failed to generate description. Please try again.";
  }
};

export const suggestSubtasks = async (title: string, description: string): Promise<string[]> => {
    if (!ai) return [];

    try {
        const prompt = `
          For a technical task titled "${title}" with description "${description}", break it down into 3-6 actionable subtasks (checklist items).
          Return ONLY a raw JSON array of strings. Do not use Markdown code blocks.
          Example output: ["Setup environment", "Create API endpoint", "Write unit tests"]
        `;
    
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
            responseMimeType: "application/json",
          }
        });
        
        const text = response.text;
        if (!text) return [];
        
        // Clean up any potential markdown formatting just in case
        const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanText);
      } catch (error) {
        console.error("Error generating subtasks:", error);
        return [];
      }
}