/**
 * telegramBot.js
 * ----------------
 * A plain Node.js wrapper around the Telegram Bot API. No Express needed
 * to use this file by itself - import the class and call its methods.
 *
 *   const TelegramBot = require("./telegramBot");
 *   const bot = new TelegramBot("123456:ABC-YourTokenHere");
 *   await bot.sendMessage(chatId, "Hello!");
 *   await bot.sendPhoto(chatId, "./image.jpg", "Nice pic");
 *
 * media (photo/video/document/audio/animation) can be:
 *   - a local file path   -> uploaded directly (multipart)
 *   - a URL                -> Telegram fetches it server-side
 *   - a Telegram file_id   -> reuses a file already on Telegram's servers
 */

const fs = require("fs");
const path = require("path");
const axios = require("axios");
const FormData = require("form-data");

class TelegramBot {
    constructor(token) {
        if (!token) throw new Error("A bot token is required. Get one from @BotFather.");
        this.token = token;
        this.baseUrl = `https://api.telegram.org/bot${token}`;
    }

    // ---------- internal helpers ----------
    async _post(method, data = {}) {
        const res = await axios.post(`${this.baseUrl}/${method}`, data);
        if (!res.data.ok) throw new Error(`Telegram API error on ${method}: ${JSON.stringify(res.data)}`);
        return res.data.result;
    }

    async _postForm(method, form) {
        const res = await axios.post(`${this.baseUrl}/${method}`, form, {
            headers: form.getHeaders(),
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
        });
        if (!res.data.ok) throw new Error(`Telegram API error on ${method}: ${JSON.stringify(res.data)}`);
        return res.data.result;
    }

    _isLocalFile(value) {
        return typeof value === "string" && fs.existsSync(value) && fs.statSync(value).isFile();
    }

    // ---------- text ----------
    async sendMessage(chatId, text, options = {}) {
        return this._post("sendMessage", { chat_id: chatId, text, ...options });
    }

    async editMessageText(chatId, messageId, newText) {
        return this._post("editMessageText", { chat_id: chatId, message_id: messageId, text: newText });
    }

    async deleteMessage(chatId, messageId) {
        return this._post("deleteMessage", { chat_id: chatId, message_id: messageId });
    }

    // ---------- media ----------
    async sendPhoto(chatId, photo, caption) {
        return this._sendMedia("sendPhoto", "photo", chatId, photo, caption);
    }

    async sendVideo(chatId, video, caption) {
        return this._sendMedia("sendVideo", "video", chatId, video, caption);
    }

    async sendDocument(chatId, document, caption) {
        return this._sendMedia("sendDocument", "document", chatId, document, caption);
    }

    async sendAudio(chatId, audio, caption) {
        return this._sendMedia("sendAudio", "audio", chatId, audio, caption);
    }

    async sendAnimation(chatId, animation, caption) {
        return this._sendMedia("sendAnimation", "animation", chatId, animation, caption);
    }

    async sendVoice(chatId, voice) {
        return this._sendMedia("sendVoice", "voice", chatId, voice, null);
    }

    async _sendMedia(method, field, chatId, media, caption) {
        if (this._isLocalFile(media)) {
            const form = new FormData();
            form.append("chat_id", chatId);
            if (caption) form.append("caption", caption);
            form.append(field, fs.createReadStream(media), path.basename(media));
            return this._postForm(method, form);
        } else {
            // URL or file_id - no upload needed
            const data = { chat_id: chatId, [field]: media };
            if (caption) data.caption = caption;
            return this._post(method, data);
        }
    }

    // ---------- extras ----------
    async sendLocation(chatId, latitude, longitude) {
        return this._post("sendLocation", { chat_id: chatId, latitude, longitude });
    }

    async sendPoll(chatId, question, options, isAnonymous = true) {
        return this._post("sendPoll", {
            chat_id: chatId,
            question,
            options: JSON.stringify(options),
            is_anonymous: isAnonymous,
        });
    }

    async sendChatAction(chatId, action = "typing") {
        return this._post("sendChatAction", { chat_id: chatId, action });
    }

    async getUpdates(offset) {
        const data = offset ? { offset } : {};
        return this._post("getUpdates", data);
    }

    async getMe() {
        return this._post("getMe");
    }
}

module.exports = TelegramBot;