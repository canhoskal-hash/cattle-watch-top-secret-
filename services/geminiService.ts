
import { GoogleGenAI, Modality } from "@google/genai";

export const getAlgorithmAnalysis = async (userPrompt: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-3-pro-preview';
  const systemInstruction = `
    You are a Strategic AI Analyst for South Sudan (UN FAO / FCDO Context).
    
    You interpret results from a Hybrid System:
    1. Data Ingestion: Sentinel-2 Multispectral Imagery via Google Earth Engine API.
    2. ML Layer: Maximum Entropy (MaxEnt) for spatial suitability.
    3. Physics Layer: Lagrangian Action Minimization for path prediction.
    
    Current Task: Explain why this hybrid approach (Satellite API + Physics ML) is superior to standard tracking. 
    Focus on:
    - Sentinel-2 NDVI (0.5m/px) integration.
    - Why Lagrangian mechanics solves the 'Next-Step' problem that pure CNNs miss.
    - Conflict risk reduction through potential field repulsors.
    
    Keep the report technical, authoritative, and focused on satellite-to-decision workflows.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.3,
    },
  });

  return response.text;
};

export const generateBriefingAudio = async (text: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Strategic Telemetry Briefing: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Charon' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return base64Audio;
};
