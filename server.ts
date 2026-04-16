import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://bhairocky221:Aravind21081999@agenticai.zum19he.mongodb.net/";

async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err);
  }
}

// Gemini AI Setup
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Calculation Schema
const CalculationSchema = new mongoose.Schema({
  uid: String,
  dealerUid: String,
  cropName: String,
  totalWeight: Number,
  rate: Number,
  bags: Number,
  deductionApplied: Number,
  finalWeight: Number,
  totalAmount: Number,
  cashCut: Number,
  labourCharges: Number,
  tractorCharges: Number,
  finalPayable: Number,
  receiptUrl: String,
  createdAt: { type: Date, default: Date.now }
});

const Calculation = mongoose.model("Calculation", CalculationSchema);

async function startServer() {
  await connectDB();
  
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" 
    });
  });

  // OCR Endpoint
  app.post("/api/ocr", async (req, res) => {
    const { image } = req.body;
    if (!image) return res.status(400).json({ error: "No image provided" });

    try {
      const model = (genAI as any).getGenerativeModel({ model: "gemini-1.5-flash" });
      
      const prompt = "Extract the total weight (in kg), crop name, and date from this weight bridge receipt. Return the result in JSON format with keys: totalWeight (number), cropName (string), date (string). If a value is not found, use null. Only return the JSON.";
      
      const result = await model.generateContent([
        prompt,
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: image.split(",")[1] || image,
          },
        },
      ]);

      const response = await result.response;
      const text = response.text();
      
      // Clean up the response text (sometimes Gemini adds markdown code blocks)
      const cleanedText = text.replace(/```json|```/g, "").trim();
      res.json(JSON.parse(cleanedText));
    } catch (err: any) {
      console.error("OCR API Error:", err);
      res.status(500).json({ error: "Failed to process image", details: err.message });
    }
  });

  // Save Calculation to MongoDB
  app.post("/api/calculations", async (req, res) => {
    try {
      const newCalc = new Calculation(req.body);
      const saved = await newCalc.save();
      res.status(201).json(saved);
    } catch (err) {
      console.error("Save Calculation Error:", err);
      res.status(500).json({ error: "Failed to save calculation" });
    }
  });

  // Fetch calculations for a user
  app.get("/api/calculations/user/:uid", async (req, res) => {
    try {
      const calcs = await Calculation.find({ 
        $or: [{ uid: req.params.uid }, { dealerUid: req.params.uid }] 
      }).sort({ createdAt: -1 });
      res.json(calcs);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch calculations" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
