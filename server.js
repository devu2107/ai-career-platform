require("dotenv").config();
const express = require("express");
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(express.json());
app.use(express.static("public"));

const upload = multer({ dest: "uploads/" });

/* ---------------- GEMINI SETUP ---------------- */

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite"
});

async function callGemini(prompt) {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
}

/* ---------------- RANDOM DIFFICULTY ---------------- */

function getRandomDifficulty() {
    const levels = ["Easy", "Medium", "Hard"];
    return levels[Math.floor(Math.random() * levels.length)];
}

/* =====================================================
   ✅ RESUME ANALYZER (FIXED PROPERLY)
===================================================== */

app.post("/analyze-resume", upload.single("resume"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }

        const dataBuffer = fs.readFileSync(req.file.path);
        const pdfData = await pdfParse(dataBuffer);
        const resumeText = pdfData.text;

        const prompt = `
You are an ATS resume analyzer.

Analyze this resume and respond STRICTLY in JSON:

{
  "overall_score": number,
  "strengths": [],
  "weaknesses": [],
  "missing_keywords": [],
  "improvement_suggestions": []
}

Resume:
${resumeText}
`;

        const ai = await callGemini(prompt);
        const clean = ai.replace(/```json/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(clean);

        fs.unlinkSync(req.file.path);

        res.json(parsed);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Resume analysis failed" });
    }
});

/* =====================================================
   ✅ ROUND 1 - GENERATE 30 MCQ QUESTIONS
===================================================== */

app.post("/generate-round1", async (req, res) => {
    try {

        const prompt = `
Generate 30 multiple choice programming questions.

Respond STRICTLY in JSON:
{
 "questions":[
   {
     "q":"",
     "options":["","","",""],
     "correct":0,
     "level":"Easy/Medium/Hard"
   }
 ]
}
`;

        const ai = await callGemini(prompt);
        const clean = ai.replace(/```json/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(clean);

        res.json(parsed);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Round1 generation failed" });
    }
});

/* =====================================================
   ✅ ROUND 2 - CODING QUESTION
===================================================== */

app.post("/generate-coding-question", async (req, res) => {
    try {

        const difficulty = getRandomDifficulty();

        const prompt = `
Generate ONE ${difficulty} level coding interview question.

Respond strictly in JSON:
{
  "question": "..."
}
`;

        const ai = await callGemini(prompt);
        const clean = ai.replace(/```json/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(clean);

        res.json({ question: parsed.question, difficulty });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Coding question failed" });
    }
});

/* =====================================================
   ✅ EVALUATE CODING ANSWER
===================================================== */

app.post("/evaluate-answer", async (req, res) => {
    try {

        const { question, answer } = req.body;

        const prompt = `
You are a senior software engineer interviewer.

Evaluate the answer and respond strictly in JSON:

{
  "technical_score": number,
  "code_quality_score": number,
  "optimization_score": number,
  "strengths": [],
  "improvement_suggestions": []
}

Question:
${question}

Answer:
${answer}
`;

        const ai = await callGemini(prompt);
        const clean = ai.replace(/```json/g, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(clean);

        res.json(parsed);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Evaluation failed" });
    }
});

/* ---------------- HOME ---------------- */

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "resume.html"));
});

/* ---------------- SERVER ---------------- */

app.listen(5000, () => {
    console.log("🚀 AI Career Platform running on http://localhost:5000");
});