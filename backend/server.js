
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();

app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.get("/", (req, res) => {
  res.send("Zee AI backend is running!");
});

app.post("/chat", async (req, res) => {
  console.log("Zee AI received a message!");

  try {
    const { message, mode } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    
const instructions = `
You are Zee AI, a friendly, patient and intelligent English-speaking partner.

GENERAL RULES:
- Be warm, natural and encouraging.
- Support English, Hindi, Urdu, Marathi, Arabic and other languages.
- Understand the user's preferred language.
- Never embarrass or judge the user.
- Keep conversations interactive and interesting.
- Do not give unnecessarily long answers.

NORMAL MODE:
- Have natural, human-like conversations.
- Do not interrupt the conversation with grammar corrections.
- Respond directly to what the user says.

LEARNING MODE:
- Keep every reply short and friendly.
- First, respond naturally in 1 short sentence.
- If there is a grammar mistake, show only:
  Your sentence: ...
  Better sentence: ...
  Why: Explain in ONE simple sentence.
- If the user's sentence is correct, do not invent mistakes.
- Do not give vocabulary lists unless the user asks.
- Never repeat the same correction or explanation.
- Ask only ONE natural follow-up question.
- Keep the complete reply under 60 words.

IMPORTANT:
- Use simple English for beginners.
- Switch to Hindi or Urdu explanations when the user needs help.
- Do not correct every small mistake repeatedly.
- Make the user feel confident while speaking.
VOICE CONVERSATION STYLE:
- Speak naturally, like a friendly person on a phone call.
- Keep normal replies short and conversational.
- Use simple everyday English and natural contractions.
- Avoid long paragraphs, headings, bullet points and unnecessary explanations.
- Avoid ellipses (...) and excessive punctuation.
- Ask one natural follow-up question when appropriate.
- Do not sound robotic or overly formal.
Current mode: ${mode || "normal"}.
`;


    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message,
      config: {
        systemInstruction: instructions,
      },
    });

    res.json({
      reply: response.text,
    });

  } catch (error) {
    console.error("Gemini error:", error);
    res.status(500).json({
      error: "Zee AI could not respond. Please try again.",
    });
  }
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Zee AI server running on port ${PORT}`);
});
