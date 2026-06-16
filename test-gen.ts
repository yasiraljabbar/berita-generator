import { GoogleGenAI } from "@google/genai";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config();

async function run() {
    try {
        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY,
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          });
        console.log("Using API key:", process.env.GEMINI_API_KEY ? "Yes" : "No");

        const prompt = "A photorealistic cat";
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
              parts: [
                { text: prompt },
              ],
            },
            config: {
              imageConfig: {
                aspectRatio: "16:9"
              }
            },
          });
          
        let base64Image = null;
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData && part.inlineData.data) {
                base64Image = "FOUND IMAGE";
                break;
            }
        }    
        console.log("Success! Image:", base64Image ? "Found" : "Not Found");
    } catch (e) {
        console.error("Error!!!", e);
    }
}
run();
