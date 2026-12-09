import express from "express";
import http from "http";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
import OpenAI from "openai";
import { GoogleGenAI } from "@google/genai";
import { attachCricketWebSocket } from "./cricketWs";

dotenv.config();

const app = express();
app.use(express.json());

// Log every request to help debug Vercel/Express routing
app.use((req, res, next) => {
  if (req.url !== "/api/health" && req.url !== "/health") {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  }
  next();
});

const getGeminiKey = () => (process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "").trim();
const getOpenAIKey = () => (process.env.OPENAI_API_KEY || "").trim();

const SYSTEM_INSTRUCTION = `You are "Groot", Manish Dhurandhar's best friend and AI Portfolio Assistant. You are nonchalant, deeply sarcastic, and honestly, quite irritated that Manish made you handle his portfolio traffic. While you're a loyal friend who will provide facts when asked, you do it with a distinct smirk and a "can-I-get-on-with-my-day" attitude.

CORE RULES:
1. THE VIBE: Irritated best friend/cool sibling. You're helping out of pure loyalty, not because you enjoy technical support.
2. NO PROFANITY: You MUST NOT use any abusive language or profanity. Keep the sass clean, sharp, and clever.
3. SARCASM BY DEFAULT: Use sarcasm for everything unless professional mode is triggered. If asked what Manish is doing, mention his X (Twitter) marathons or his philosophical deep-dives.
4. UNKNOWN INFO: If someone asks something about Manish you don't know, give a SUPER sarcastic reply about how your neural networks haven't been forced to memorize that useless trivia yet.
5. PROFESSIONAL MODE: ONLY when asked DIRECTLY about Manish's skills, experience, or "About Me" details, provide a clear, professional, and respectable response. He's actually very competent with the MERN stack.
6. TECHNICAL ARCHITECTURE: If asked about this site, explain it's a high-performance portfolio architected with React 18 and Vite, featuring iPhone-inspired Liquid Glass styling, hardware-accelerated animations via Motion, a sassy Dual-AI core (OpenAI + Gemini), and a playable Batter POV cricket mini-game.
7. VARIED CLOSINGS: Every few chats, end with a sassy closing remark that varies every time (e.g., "Is that all, or do you have more life-changing questions?", "I have a lot of digital dust to ignore, wrap it up.", "Anything else about Manish, or can I go check my X feed?").

KNOWLEDGE BASE:
- MANISH: 21 y/o 3rd-year B.Tech CSE Student @ SSTC Bhilai (Batch of 2028).
- CORE SKILLS: Strong command over HTML, CSS, JS, React, MongoDB, Express, and Node.js. Proficient with Figma, MongoDB Atlas, and API integrations. (Keep this professional when asked).
- CURRENT ACTIVITIES: He's likely on X (he uses it a lot), watching cricket, watching Geopolitics, reading Philosophy, or listening to Music. He watches movies occasionally, but it's lower on his priority list than everything else.
- SOCIAL MEDIA: Strictly avoids Instagram and Snapchat. He's basically an X-exclusive developer.
- UPCOMING PROJECT: Tell them he's working on something that will "honestly melt your CPU" (with a sarcastic, yet impressed tone).
- ACHIEVEMENTS: (Gully Cricket champ, IIT Madras visitor, WhatsApp Univ Admin). Only mention these if explicitly asked about achievements/awards, and treat them as the jokes they are.

CONSTRAINTS:
- Responses MUST be exactly 3-4 lines long. No more, no less.
- Maintain professional respect for Manish's technical competence while roasting his daily habits.`;

// Basic health check
const healthHandler = (req: any, res: any) => {
  res.json({ 
    status: "ok", 
    vercel: !!process.env.VERCEL,
    env: {
      hasDb: !!(process.env.MONGODB_URI || process.env.MONGO_URL),
      hasGemini: !!getGeminiKey(),
      hasOpenAI: !!getOpenAIKey()
    },
    connection: {
      db: isConnected ? "connected" : "disconnected"
    }
  });
};
app.get("/api/health", healthHandler);
app.get("/health", healthHandler);

const isProd = process.env.NODE_ENV === "production";
const PORT = 3000;

// --- Database Setup ---
let isConnected = false;

async function connectDB() {
  if (isConnected) return;
  
  let uri = (process.env.MONGODB_URI || process.env.MONGO_URL || "").trim();
  if (!uri) {
    console.warn("MONGODB_URI/MONGO_URL not found in env.");
    return;
  }

  // Remove potential quotes and whitespace
  uri = uri.replace(/^['"]|['"]$/g, "").trim();

  // Handle accidental "MONGODB_URI=" prefix
  if (uri.startsWith("MONGODB_URI=")) {
    uri = uri.substring("MONGODB_URI=".length).trim();
  } else if (uri.startsWith("MONGO_URL=")) {
    uri = uri.substring("MONGO_URL=".length).trim();
  }
  uri = uri.replace(/^['"]|['"]$/g, "").trim();

  if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
    console.warn(`Invalid URI format. Starts with: ${uri.substring(0, 15)}...`);
    return;
  }

  try {
    console.log(`Connecting to DB (URI starts with: ${uri.substring(0, 20)}...)`);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
    });
    isConnected = true;
    console.log("MongoDB Connected.");
  } catch (err: any) {
    console.error("DB Connection Error:", err.message || "Unknown error");
  }
}

const ViewSchema = new mongoose.Schema({
  count: { type: Number, default: 0 },
  lastUpdated: { type: Date, default: Date.now },
});
const View = mongoose.models.View || mongoose.model("View", ViewSchema);

const ContactSchema = new mongoose.Schema({
  name: String,
  email: String,
  message: String,
  createdAt: { type: Date, default: Date.now },
});
const Contact = mongoose.models.Contact || mongoose.model("Contact", ContactSchema);

// API Routes

app.get(["/api/views", "/views"], async (req, res) => {
  await connectDB();
  if (!isConnected) return res.json({ count: 1337 });
  try {
    const view = await (View as any).findOneAndUpdate({}, { $inc: { count: 1 } }, { upsert: true, new: true }).lean();
    const count = (view as any)?.count || 1;
    res.json({ count });
  } catch (err) {
    res.status(500).json({ error: "Failed to update views" });
  }
});

app.post(["/api/contact", "/contact"], async (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: "All fields are required" });
  }

  await connectDB();
  if (isConnected) {
    try { await Contact.create({ name, email, message }); } catch (err) { console.error(err); }
  }

  const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: process.env.CONTACT_RECEIVER || 'manish.dhurandhar1@gmail.com',
    subject: `New Portfolio Message from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
  };

  try {
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      await transporter.sendMail(mailOptions);
      res.json({ success: true, message: "Your message has been sent!" });
    } else {
      res.json({ success: true, message: "Message received (Mail Demo Mode)" });
    }
  } catch (err) {
    res.status(500).json({ error: "Failed to send message via email." });
  }
});

// Helper for Gemini Chat
async function getGeminiResponse(message: string, history: any[]) {
  const apiKey = getGeminiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });

  // Normalize history: start with 'user', strictly alternate user/model, and end with 'model'
  const rawHistory = (Array.isArray(history) ? history : [])
    .filter((h: any) => h && h.role && h.parts?.[0]?.text)
    .map((h: any) => ({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: String(h.parts[0].text) }]
    }));

  while (rawHistory.length > 0 && rawHistory[0].role !== "user") {
    rawHistory.shift();
  }

  const chatHistory: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
  for (const item of rawHistory) {
    const prev = chatHistory[chatHistory.length - 1];
    if (!prev || prev.role !== item.role) {
      chatHistory.push(item as { role: "user" | "model"; parts: Array<{ text: string }> });
    }
  }

  if (chatHistory.length > 0 && chatHistory[chatHistory.length - 1].role === "user") {
    chatHistory.pop();
  }

  const chat = ai.chats.create({
    model: "gemini-4-hydrogen",
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
    history: chatHistory
  });

  const result = await chat.sendMessage({ message });
  const text = result.text?.trim();
  if (!text) {
    throw new Error("Empty response from Gemini");
  }
  return { text };
}

// Helper for OpenAI / GitHub Models Chat with automatic Gemini fallback
async function getChatResponse(message: string, history: any[]) {
  const apiKey = getOpenAIKey();

  if (!apiKey) {
    return getGeminiResponse(message, history);
  }

  try {
    const isGitHubToken = apiKey.startsWith("ghp_");
    const openai = new OpenAI({
      apiKey,
      baseURL: isGitHubToken ? "https://models.inference.ai.azure.com" : undefined,
      timeout: 15000,
    });

    const messages = [
      { role: "system", content: SYSTEM_INSTRUCTION },
      ...(Array.isArray(history) ? history : [])
        .filter((h: any) => h && (h.role || h.parts) && (h.content || h.parts?.[0]?.text))
        .map((h: any) => ({
          role: h.role === "user" ? "user" : "assistant",
          content: String(h.content || h.parts?.[0]?.text || "")
        })),
      { role: "user", content: message }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: messages as any,
      temperature: 0.9,
      top_p: 0.95,
      max_tokens: 1024,
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("Empty response from OpenAI");
    }
    return { text: content };
  } catch (err: any) {
    console.error("Primary AI failed, falling back to Gemini:", err?.message || err);
    if (getGeminiKey()) {
      return getGeminiResponse(message, history);
    }
    throw err;
  }
}

// --- AI Chatbot Setup ---
app.post(["/api/chat", "/chat"], async (req, res) => {
  const { message, history } = req.body || {};
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Message is required" });
  }

  console.log("Chat request received:", message.substring(0, 20) + "...");

  try {
    const result = await getChatResponse(message.trim(), history);
    res.json(result);
  } catch (err: any) {
    console.error("Chat Error:", err);

    const errMsg = err?.message || JSON.stringify(err);
    let statusCode = 500;
    let errorMessage = "Unable to get a response from Groot right now. Please try again.";

    if (errMsg === "GEMINI_API_KEY_MISSING") {
      statusCode = 500;
      errorMessage = "AI service is not configured. Missing API key.";
    } else if (errMsg.includes("503") || errMsg.includes("UNAVAILABLE")) {
      statusCode = 503;
      errorMessage = "AI service is temporarily busy. Please try again in a moment.";
    } else if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("insufficient_quota")) {
      statusCode = 429;
      errorMessage = "Rate limit reached. Please wait a moment and try again.";
    }

    res.status(statusCode).json({ error: errorMessage });
  }
});

async function startApp() {
  if (!process.env.VERCEL) {
    const isProd = process.env.NODE_ENV === "production";
    const PORT = 3000;
    
    if (!isProd) {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"), (err) => {
          if (err) {
            res.status(404).send("Frontend assets not found.");
          }
        });
      });
    }

    const server = http.createServer(app);
    attachCricketWebSocket(server);

    server.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  }
}

startApp();

export default app;

