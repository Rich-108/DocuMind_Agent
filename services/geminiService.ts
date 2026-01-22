
import { GoogleGenAI, Part, Modality, Content, Type } from "@google/genai";
import { DocFile, Message, ActionItem } from "../types";
import { SYSTEM_INSTRUCTIONS, GEMINI_MODEL, TTS_MODEL, DEFAULT_VOICE } from "../constants";

// Correct GoogleGenAI initialization using the direct process.env.API_KEY string
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const categorizeDocument = async (file: DocFile): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          parts: [
            { inlineData: { data: file.base64.split(',')[1], mimeType: file.type } },
            { text: "Briefly categorize this document into ONE word: Legal, Financial, Technical, Administrative, or Strategic." }
          ]
        }
      ],
      config: { temperature: 0.1 }
    });
    // Accessing text as a property
    return response.text?.trim() || "Uncategorized";
  } catch (e) {
    return "General";
  }
};

export const extractDocumentText = async (file: DocFile): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          parts: [
            { inlineData: { data: file.base64.split(',')[1], mimeType: file.type } },
            { text: "Extract all the text content from this document for narration. Provide only the text, no extra comments." }
          ]
        }
      ],
      config: { temperature: 0.1 }
    });
    return response.text || "No text content found.";
  } catch (e) {
    return "Failed to extract text for narration.";
  }
};

export const extractActionItems = async (files: DocFile[], language?: string): Promise<ActionItem[]> => {
  if (files.length === 0) return [];

  const fileParts: Part[] = files.map(file => ({
    inlineData: {
      data: file.base64.split(',')[1],
      mimeType: file.type
    }
  }));

  const translationInstruction = language ? SYSTEM_INSTRUCTIONS.TRANSLATION_PROTOCOL(language) : "";

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [
      {
        parts: [
          ...fileParts,
          { text: `PERFORM A RIGOROUS FORENSIC SCAN across all provided documents. 
          Identify every specific commitment, action item, task, milestone, or deadline mentioned. 
          Include implicit tasks (e.g., if a document says "We must review this by Friday", create an action item for it).
          For each item, extract:
          - description: Clear summary of the task.
          - assignee: The specific person, department, or 'Unassigned'.
          - deadline: The exact date mentioned, or 'TBD' if none.
          - source: The exact filename from the provided files.
          
          ${translationInstruction}` }
        ]
      }
    ],
    config: {
      temperature: 0.0, // Maximum precision
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING, description: "Detailed description of the task or commitment." },
            assignee: { type: Type.STRING, description: "Name of the person or role responsible." },
            deadline: { type: Type.STRING, description: "The deadline date as mentioned in the text." },
            source: { type: Type.STRING, description: "The exact filename of the document where this item was found." }
          },
          required: ["description", "assignee", "deadline", "source"]
        }
      }
    }
  });

  try {
    const rawJson = JSON.parse(response.text || "[]");
    return rawJson.map((item: any) => ({
      ...item,
      id: Math.random().toString(36).substr(2, 9),
      status: 'Pending'
    }));
  } catch (err) {
    console.error("Failed to parse action items JSON", err);
    return [];
  }
};

export const sendMessageToGemini = async (
  prompt: string,
  files: DocFile[],
  history: Message[],
  isCitationMode: boolean,
  targetLanguage?: string,
  isPlainText: boolean = false
): Promise<string> => {
  const fileParts: Part[] = files.map(file => ({
    inlineData: {
      data: file.base64.split(',')[1],
      mimeType: file.type
    }
  }));

  let systemInstruction = isCitationMode 
    ? `${SYSTEM_INSTRUCTIONS.BASE} ${SYSTEM_INSTRUCTIONS.CITATION_ADDON}`
    : SYSTEM_INSTRUCTIONS.BASE;

  if (isPlainText) {
    systemInstruction += `\n${SYSTEM_INSTRUCTIONS.PLAIN_TEXT_ADDON}`;
  }

  if (targetLanguage) {
    systemInstruction += `\n${SYSTEM_INSTRUCTIONS.TRANSLATION_PROTOCOL(targetLanguage)}`;
  }

  const chatHistory: Content[] = history.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  chatHistory.push({
    role: 'user',
    parts: [
      ...fileParts,
      { text: prompt }
    ]
  });

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: chatHistory,
    config: {
      systemInstruction,
      temperature: isPlainText ? 0.0 : 0.2, // Lower temperature for more consistent formatting in plain text
    }
  });

  // Accessing text as a property
  return response.text || "Operational Error: Analysis stream interrupted.";
};

export const generateTTS = async (text: string): Promise<string | undefined> => {
  const response = await ai.models.generateContent({
    model: TTS_MODEL,
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: DEFAULT_VOICE },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
};

export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
