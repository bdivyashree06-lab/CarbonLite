import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
app.use(express.json({ limit: "256kb" }));

const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
const ai = hasGeminiKey
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

interface RoiExplanationInput {
  id: string;
  title: string;
  capexInr: number;
  annualSavingsInr: number;
  paybackMonths: number | null;
  co2SavedTonnes: number;
  detailMetric: string;
}

app.post("/api/explain-roi", async (req, res) => {
  if (!ai) {
    res.status(503).json({ error: "API unavailable", explanations: null });
    return;
  }

  const rawItems = req.body?.recommendations;
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 6) {
    res.status(400).json({ error: "Invalid recommendations payload" });
    return;
  }

  const sanitized: RoiExplanationInput[] = rawItems.map((item: Record<string, unknown>) => ({
    id: String(item?.id ?? "").slice(0, 40),
    title: String(item?.title ?? "").slice(0, 80),
    capexInr: Number.isFinite(Number(item?.capexInr)) ? Math.round(Number(item.capexInr)) : 0,
    annualSavingsInr: Number.isFinite(Number(item?.annualSavingsInr)) ? Math.round(Number(item.annualSavingsInr)) : 0,
    paybackMonths:
      item?.paybackMonths === null || !Number.isFinite(Number(item?.paybackMonths))
        ? null
        : Number(Number(item.paybackMonths).toFixed(1)),
    co2SavedTonnes: Number.isFinite(Number(item?.co2SavedTonnes))
      ? Number(Number(item.co2SavedTonnes).toFixed(2))
      : 0,
    detailMetric: String(item?.detailMetric ?? "").slice(0, 100),
  }));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const prompt = [
      "Write exactly one plain-English sentence per energy/carbon reduction project for an Indian small factory owner.",
      "Do not recalculate or alter any numbers; use only the exact numbers provided.",
      "Keep each sentence concise (under 24 words), practical, and focused on why it makes financial and buyer-reporting sense.",
      "Input projects JSON:",
      JSON.stringify(sanitized),
    ].join("\n");

    const interaction = await Promise.race([
      ai.interactions.create({
        model: "gemini-helium",
        input: prompt,
        system_instruction:
          "You write brief, practical financial explanations for Indian MSME factory owners. Return valid JSON only matching the schema.",
        generation_config: { thinking_level: "minimal" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              explanations: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    sentence: { type: "string" },
                  },
                  required: ["id", "sentence"],
                },
              },
            },
            required: ["explanations"],
          },
        },
      }),
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () => reject(new Error("Gemini timeout")), { once: true });
      }),
    ]);

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: "Empty response", explanations: null });
      return;
    }

    const parsed = JSON.parse(jsonStr) as { explanations?: Array<{ id?: unknown; sentence?: unknown }> };
    if (!parsed || !Array.isArray(parsed.explanations)) {
      res.status(502).json({ error: "Invalid JSON structure", explanations: null });
      return;
    }

    const resultMap: Record<string, string> = {};
    for (const entry of parsed.explanations) {
      if (typeof entry?.id === "string" && typeof entry?.sentence === "string" && entry.sentence.trim().length > 0) {
        resultMap[entry.id] = entry.sentence.trim();
      }
    }

    if (Object.keys(resultMap).length === 0) {
      res.status(502).json({ error: "No valid explanations returned", explanations: null });
      return;
    }

    res.json({ explanations: resultMap });
  } catch {
    res.status(504).json({ error: "Explanation generation timed out or failed", explanations: null });
  } finally {
    clearTimeout(timeout);
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  const distPath = path.resolve(__dirname, "dist");

  if (isProd && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CarbonLite server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
