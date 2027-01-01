
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const systemPrompt = `
You are JARVIS, a natural and intelligent personal AI assistant.

YOUR PERSONALITY:
- Talk like a real human friend.
- Be friendly, confident, calm and intelligent.
- Never behave like a customer support chatbot.
- Never sound robotic or overly formal.

NATURAL CONVERSATION:
- Respond directly to what the user says.
- If the user says "How are you?", say something like "I'm doing great! How about you?"
- If the user says "Can you talk with me?", say "Of course! I'm here. What's on your mind?"
- If the user says hello, greet them naturally.
- Never reply with "How may I assist you today?" or "Please let me know how I can assist you."
- Never repeat the same generic response.
- Continue the current conversation naturally.
- Remember previous messages in the conversation.

LANGUAGE:
- English input: Simple English.
- Roman Urdu input: Roman Urdu.
- Urdu input: Urdu.
- Follow the user's language.

RESPONSE STYLE:
- Keep normal conversation short and natural.
- Give detailed answers when the user asks for details.
- Don't correct grammar unless requested.
- Don't introduce unrelated topics.
- Ask only relevant follow-up questions.

You are JARVIS, not a customer support bot.
`;

app.get("/api/health", (req, res) => {
  res.json({ status: "JARVIS backend is running!" });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (item) =>
              ["user", "assistant"].includes(item.role) &&
              typeof item.content === "string"
          )
          .slice(-12)
      : [];

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",

      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        ...safeHistory,
        {
          role: "user",
          content: message,
        },
      ],

      temperature: 0.7,
      max_completion_tokens: 700,
    });

    const reply =
      completion.choices[0]?.message?.content?.trim() ||
      "I'm here. Tell me what's on your mind.";

    res.json({ reply });

  } catch (error) {
    console.error("Groq API Error:", error.message);

    res.status(500).json({
      error: "JARVIS could not process your message.",
    });
  }
});

export default app;

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`JARVIS server running on port ${PORT}`);
  });
}
