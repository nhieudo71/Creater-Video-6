import { GoogleGenAI } from '@google/genai';

export async function generateThumbnail(prompt: string, aspectRatio: string = "16:9", apiKey?: string) {
  const currentKey = apiKey || process.env.GEMINI_API_KEY;
  if (!currentKey) {
    throw new Error('API Key is missing. Vui lòng nhập API Key.');
  }
  const ai = new GoogleGenAI({ apiKey: currentKey });
  
  try {
    const response = await ai.models.generateImages({
      model: 'imagen-3.0-generate-001',
      prompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio,
      },
    });

    const base64EncodeString = response.generatedImages[0].image.imageBytes;
    return `data:image/jpeg;base64,${base64EncodeString}`;
  } catch (error) {
    console.error('Error generating thumbnail:', error);
    throw error;
  }
}
