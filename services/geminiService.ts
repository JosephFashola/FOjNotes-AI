
import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, Task, CalendarEvent } from "../types";

export const expandIdea = async (transcript: string, profile: UserProfile): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `You are a high-level strategic advisor specialized in expanding the ideas of ${profile.name || 'a busy professional'}.
    
    USER CONTEXT:
    - Professional Background: ${profile.professionalContext || 'General Professional'}
    - Preferred Style: ${profile.communicationStyle || 'Standard Professional'}
    
    INPUT TRANSCRIPT:
    "${transcript}"
    
    TASK:
    Analyze the transcript and generate an "Idea Expansion Module" that includes:
    1. **Key Concept Identification**: Extract the 3 most significant concepts mentioned.
    2. **Deep Exploration**: For each concept, provide a "Deep Dive" that explores implications, technical nuances, or creative possibilities the user hinted at.
    3. **The "Unspoken Next"**: Propose 2-3 innovative directions or questions that the user hasn't thought of yet, tailored specifically to their professional context.
    4. **Critical Follow-up Questions**: 3 questions designed to challenge the user and force deeper retention.
    
    Use clear Markdown formatting with structured headers and bold highlights.`,
    config: {
      thinkingConfig: { thinkingBudget: 4096 }
    }
  });
  
  return response.text || "Failed to expand ideas.";
};

export const processNoteIntelligence = async (transcript: string, profile: UserProfile): Promise<{
  structuredNote: string;
  tasks: Task[];
  calendarEvents: CalendarEvent[];
}> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Analyze the following transcript from ${profile.name || 'a user'} (${profile.professionalContext}).
    
    Transcript: "${transcript}"
    
    Instructions:
    1. Create a structured professional memo in the user's style: "${profile.communicationStyle}".
    2. Extract any explicit or implicit tasks/to-dos.
    3. Identify any mentions of scheduling, reminders, or meetings to be added to a calendar.
    
    Return the response as a JSON object matching this schema:
    {
      "structuredNote": "string (markdown)",
      "tasks": [{"text": "string", "dueDate": "string (optional)"}],
      "calendarEvents": [{"title": "string", "time": "string", "description": "string"}]
    }`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          structuredNote: { type: Type.STRING },
          tasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                dueDate: { type: Type.STRING }
              },
              required: ["text"]
            }
          },
          calendarEvents: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                time: { type: Type.STRING },
                description: { type: Type.STRING }
              },
              required: ["title", "time"]
            }
          }
        },
        required: ["structuredNote", "tasks", "calendarEvents"]
      }
    }
  });

  try {
    const data = JSON.parse(response.text || "{}");
    return {
      structuredNote: data.structuredNote || "No structured note generated.",
      tasks: (data.tasks || []).map((t: any) => ({ ...t, id: Math.random().toString(36).substr(2, 9), completed: false })),
      calendarEvents: data.calendarEvents || []
    };
  } catch (e) {
    console.error("Failed to parse intelligence data", e);
    return { structuredNote: "Error processing note intelligence.", tasks: [], calendarEvents: [] };
  }
};
