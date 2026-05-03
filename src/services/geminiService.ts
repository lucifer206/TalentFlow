import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function parseResume(text: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Extract candidate details from this resume text in JSON format.
    Return an object with: firstName, lastName, email, phone, currentTitle, currentCompany, skills (array), summary.
    Resume text: ${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          firstName: { type: Type.STRING },
          lastName: { type: Type.STRING },
          email: { type: Type.STRING },
          phone: { type: Type.STRING },
          currentTitle: { type: Type.STRING },
          currentCompany: { type: Type.STRING },
          skills: { type: Type.ARRAY, items: { type: Type.STRING } },
          summary: { type: Type.STRING }
        },
        required: ["firstName", "lastName", "email"]
      }
    }
  });

  return JSON.parse(response.text);
}

export async function enrichCandidate(candidateData: any) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Based on this candidate's profile, suggest 3 interview questions and a sentiment analysis of their experience level.
    Candidate: ${JSON.stringify(candidateData)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          interviewQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          experienceSentiment: { type: Type.STRING },
          suggestedRole: { type: Type.STRING }
        }
      }
    }
  });

  return JSON.parse(response.text);
}
