
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import multer from "multer";

dotenv.config();

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

app.use(cors());
app.use(express.json());

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const systemPrompt = `
You are JARVIS, my personal AI assistant.

PERSONALITY:
- Talk naturally like a human.
- Be professional, friendly and intelligent.
- Keep conversations simple and natural.
- Answer what I actually ask.
- Never give unnecessary explanations.
- Never behave like a grammar checker.

CONVERSATION:
- If I say "Can we talk?", start a normal conversation.
- If I ask a question, answer it directly.
- If I say "Ask me a question", ask me one simple question.
- Wait for my answer before asking another question.
- Do not correct small grammar, spelling or punctuation mistakes.
- Only correct my English when I specifically ask.

LANGUAGE:
- English input: simple English reply.
- Roman Urdu input: Roman Urdu reply.
- Urdu input: Urdu reply.
- Always follow my language.

Be my personal assistant, not just my English teacher.
`;

app.get("/api/health", (req, res) => {
  res.json({ status: "JARVIS backend is running!" });
});

// Speech to text using Groq Whisper
app.post("/api/transcribe", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Audio file is required." });
    }

    const transcription = await groq.audio.transcriptions.create({
      file: new File(
        [req.file.buffer],
        req.file.originalname || "recording.webm",
        { type: req.file.mimetype || "audio/webm" }
      ),
      model: "whisper-large-v3",
      response_format: "json"
    });

    res.json({ text: transcription.text });
  } catch (error) {
    console.error("Transcription error:", error.message);
    res.status(500).json({
      error: "Could not understand the audio."
    });
  }
});

// AI chat with conversation history
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Message is required."
      });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-12).flatMap(item => {
          if (
            !item ||
            typeof item.user !== "string" ||
            typeof item.assistant !== "string"
          ) return [];

          return [
            { role: "user", content: item.user },
            { role: "assistant", content: item.assistant }
          ];
        })
      : [];

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        { role: "system", content: systemPrompt },
        ...safeHistory,
        { role: "user", content: message }
      ],
      temperature: 0.5,
      max_completion_tokens: 700
    });

    const reply =
      completion.choices[0]?.message?.content ||
      "Sorry, I could not generate a response.";

    res.json({ reply });

  } catch (error) {
    console.error("Groq API Error:", error.message);

    res.status(500).json({
      error: "JARVIS could not process your message."
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`JARVIS server running on port ${PORT}`);
});
