/**
 * server.js
 * ----------------
 * Express server exposing the Telegram bot over REST endpoints.
 *
 * SETUP
 *   1. Create a bot with @BotFather -> get your BOT_TOKEN.
 *   2. npm install
 *   3. cp .env.example .env   then put your token in .env
 *   4. npm start              (runs on http://localhost:3000)
 *
 * FIND YOUR chat_id
 *   A bot can't message a private user until that user has messaged the
 *   bot first (e.g. sent /start). After they do, call:
 *     GET /chat-id
 *   to list available chat_ids.
 *
 * ENDPOINTS (all POST, JSON body, except where noted)
 *   POST /send-message      { chatId, text }
 *   POST /send-photo        { chatId, photo, caption? }   photo = URL or file_id
 *   POST /send-video        { chatId, video, caption? }   video = URL or file_id
 *   POST /send-document     { chatId, document, caption? }
 *   POST /send-audio        { chatId, audio, caption? }
 *   POST /send-animation    { chatId, animation, caption? }  (GIFs)
 *   POST /send-location     { chatId, latitude, longitude }
 *   POST /send-poll         { chatId, question, options: [...] }
 *   GET  /chat-id           lists recent chat_ids the bot has seen
 *
 *   UPLOADING A LOCAL FILE INSTEAD OF A URL
 *   POST /upload-photo      multipart/form-data: chatId, caption?, file=<binary>
 *   POST /upload-video      multipart/form-data: chatId, caption?, file=<binary>
 *   POST /upload-document   multipart/form-data: chatId, caption?, file=<binary>
 */

require("dotenv").config();
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const TelegramBot = require("./telegramBot");

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const PORT = process.env.PORT || 3000;

if (!TOKEN || TOKEN === "PUT_YOUR_BOT_TOKEN_HERE") {
    console.error("Missing TELEGRAM_BOT_TOKEN. Set it in your .env file.");
    process.exit(1);
}

const bot = new TelegramBot(TOKEN);
const app = express();
app.use(express.json());

// temp storage for uploaded files before forwarding to Telegram
const upload = multer({ dest: path.join(__dirname, "tmp_uploads") });
fs.mkdirSync(path.join(__dirname, "tmp_uploads"), { recursive: true });

// small helper to clean up temp files after sending
function cleanup(filePath) {
    fs.unlink(filePath, () => { });
}

// ---------- discover chat_id ----------
app.get("/chat-id", async (req, res) => {
    try {
        const updates = await bot.getUpdates();
        const chats = updates
            .map((u) => u.message || u.channel_post)
            .filter(Boolean)
            .map((m) => ({
                chat_id: m.chat.id,
                type: m.chat.type,
                name: m.chat.title || m.chat.username || m.chat.first_name,
            }));
        res.json({ chats });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---------- text ----------
app.post("/send-message", async (req, res) => {
    try {
        const { chatId, text } = req.body;
        const result = await bot.sendMessage(chatId, text);
        res.json({ ok: true, result });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------- media via URL or file_id ----------
app.post("/send-photo", async (req, res) => {
    try {
        const { chatId, photo, caption } = req.body;
        const result = await bot.sendPhoto(chatId, photo, caption);
        res.json({ ok: true, result });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post("/send-video", async (req, res) => {
    try {
        const { chatId, video, caption } = req.body;
        const result = await bot.sendVideo(chatId, video, caption);
        res.json({ ok: true, result });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post("/send-document", async (req, res) => {
    try {
        const { chatId, document, caption } = req.body;
        const result = await bot.sendDocument(chatId, document, caption);
        res.json({ ok: true, result });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post("/send-audio", async (req, res) => {
    try {
        const { chatId, audio, caption } = req.body;
        const result = await bot.sendAudio(chatId, audio, caption);
        res.json({ ok: true, result });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post("/send-animation", async (req, res) => {
    try {
        const { chatId, animation, caption } = req.body;
        const result = await bot.sendAnimation(chatId, animation, caption);
        res.json({ ok: true, result });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post("/send-location", async (req, res) => {
    try {
        const { chatId, latitude, longitude } = req.body;
        const result = await bot.sendLocation(chatId, latitude, longitude);
        res.json({ ok: true, result });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post("/send-poll", async (req, res) => {
    try {
        const { chatId, question, options } = req.body;
        const result = await bot.sendPoll(chatId, question, options);
        res.json({ ok: true, result });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------- media via direct file upload ----------
app.post("/upload-photo", upload.single("file"), async (req, res) => {
    try {
        const { chatId, caption } = req.body;
        const result = await bot.sendPhoto(chatId, req.file.path, caption);
        cleanup(req.file.path);
        res.json({ ok: true, result });
    } catch (err) {
        if (req.file) cleanup(req.file.path);
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post("/upload-video", upload.single("file"), async (req, res) => {
    try {
        const { chatId, caption } = req.body;
        const result = await bot.sendVideo(chatId, req.file.path, caption);
        cleanup(req.file.path);
        res.json({ ok: true, result });
    } catch (err) {
        if (req.file) cleanup(req.file.path);
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post("/upload-document", upload.single("file"), async (req, res) => {
    try {
        const { chatId, caption } = req.body;
        const result = await bot.sendDocument(chatId, req.file.path, caption);
        cleanup(req.file.path);
        res.json({ ok: true, result });
    } catch (err) {
        if (req.file) cleanup(req.file.path);
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Telegram bot server running on http://localhost:${PORT}`);
});