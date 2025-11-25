import { GoogleGenAI, Type } from "@google/genai";
import { AIParseResult } from "../types";

// Initialize Gemini
// NOTE: API Key must be provided in the environment variable `process.env.API_KEY`
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Parses a natural language string into a structured reminder object.
 * e.g., "Remind me to buy milk when I get to Walmart"
 */
export const parseReminderInput = async (input: string): Promise<AIParseResult> => {
  // 1. Offline / No-API Check
  if (!navigator.onLine) {
    console.log("Offline: Using local fallback parsing.");
    return parseLocally(input);
  }

  try {
    const model = 'gemini-2.5-flash';
    
    const response = await ai.models.generateContent({
      model,
      contents: `Extract the task and location from this reminder request: "${input}". 
      If no specific location name is found, leave suggestedLocationName empty.
      Return JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "A short, catchy title for the reminder",
            },
            description: {
              type: Type.STRING,
              description: "The full details of the task",
            },
            suggestedLocationName: {
              type: Type.STRING,
              description: "The name of the place, venue, or address mentioned. Empty if none.",
            },
          },
          required: ["title", "description"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    return JSON.parse(text) as AIParseResult;
  } catch (error) {
    console.error("Gemini Parse Error:", error);
    return parseLocally(input);
  }
};

// Simple Regex parser for offline mode or fallback
const parseLocally = (input: string): AIParseResult => {
  // Simple heuristic: split by " at ", " near ", " in "
  const separators = [" at ", " near ", " in ", " when I get to "];
  let splitIndex = -1;
  let separatorLength = 0;

  for (const sep of separators) {
    const idx = input.lastIndexOf(sep);
    if (idx > splitIndex) {
      splitIndex = idx;
      separatorLength = sep.length;
    }
  }

  if (splitIndex !== -1) {
    const task = input.substring(0, splitIndex).trim();
    const loc = input.substring(splitIndex + separatorLength).trim();
    return {
      title: task,
      description: input,
      suggestedLocationName: loc
    };
  }

  return {
    title: "Reminder",
    description: input,
    suggestedLocationName: undefined
  };
};
