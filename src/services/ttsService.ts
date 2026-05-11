import { GoogleGenAI } from '@google/genai';

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export async function generateTTS(text: string, voiceName: VoiceName, instructions: string, apiKey?: string) {
  const currentKey = apiKey || process.env.GEMINI_API_KEY;
  if (!currentKey) {
    throw new Error('API Key is missing. Vui lòng nhập API Key.');
  }
  const ai = new GoogleGenAI({ apiKey: currentKey });
  
  try {
    // We combine the instructions and text
    const fullPrompt = instructions ? `${instructions}:\n\n${text}` : text;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: fullPrompt }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio returned");
      
    // The data returned is raw PCM (sample rate 24000). We need to convert it to a WAV format for browser playback.
    return createWaveFromRawPCM(base64Audio, 24000);
  } catch (error) {
    console.error('Error generating TTS:', error);
    throw error;
  }
}

// Helper to convert base64 PCM to WAV blob URL
function createWaveFromRawPCM(base64PCM: string, sampleRate: number): string {
  const binaryString = atob(base64PCM);
  const pcmLength = binaryString.length;
  // It's 16-bit PCM, meaning 2 bytes per sample.
  
  const wavHeader = new ArrayBuffer(44);
  const view = new DataView(wavHeader);

  // RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmLength, true);
  writeString(view, 8, 'WAVE');

  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, 1, true); // NumChannels (1)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample

  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, pcmLength, true);

  // Create combined array
  const wavBytes = new Uint8Array(44 + pcmLength);
  wavBytes.set(new Uint8Array(wavHeader), 0);
  
  for (let i = 0; i < pcmLength; i++) {
    wavBytes[44 + i] = binaryString.charCodeAt(i);
  }

  const blob = new Blob([wavBytes], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
