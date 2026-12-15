const fs = require('fs');
const path = require('path');

// Bad words list - add more if you want
const BAD_WORDS = ['fuck', 'shit', 'bitch', 'bastard', 'damn', 'asshole', 'nigga', 'pussy', 'dick', 'whore', 'slut'];

function getDbPath() {
    return path.join(__dirname, '../database/antibadword.json');
}

function loadDb() {
    try {
        if (fs.existsSync(getDbPath())) return JSON.parse(fs.readFileSync(getDbPath(), 'utf-8'));
    } catch {}
    return {};
}

function saveDb(db) {
    const dir = path.dirname(getDbPath());
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(getDbPath(), JSON.stringify(db, null, 2));
}

async function antibadwordCommand(sock, chatId, message) {
    try {
        if (!chatId.endsWith('@g.us')) {
            return await sock.sendMessage(chatId, { text: '❌ Only in groups bro!' }, { quoted: message });
        }

        // Get sender + check admin by ourselves, no lib
        const senderId = message.key.participant || message.key.remoteJid;
        const metadata = await sock.groupMetadata(chatId);
        const participants = metadata.participants || [];
        const sender = participants.find(x => x.id === senderId || x.lid === senderId);
        const isSenderAdmin = sender && (sender.admin === 'admin' || sender.admin === 'superadmin');
        const isOwner = senderId.includes('256743647989');

        if (!isOwner && !isSenderAdmin) {
            return await sock.sendMessage(chatId, { text: '```For Group Admins Only!```' }, { quoted: message });
        }

        // Get on/off from message
        const body = message.message?.extendedTextMessage?.text || message.message?.conversation || '';
        const arg = body.trim().split(/\s+/)[1]?.toLowerCase();

        const db = loadDb();
        if (!db[chatId]) db[chatId] = { enabled: false };

        if (arg === 'on') {
            db[chatId].enabled = true;
            saveDb(db);
            return await sock.sendMessage(chatId, { text: '✅ *AntiBadword ON*\nBad words will be deleted in this group.' }, { quoted: message });
        }
        if (arg === 'off') {
            db[chatId].enabled = false;
            saveDb(db);
            return await sock.sendMessage(chatId, { text: '❌ *AntiBadword OFF*' }, { quoted: message });
        }
        if (arg === 'status' || arg === 'info') {
            return await sock.sendMessage(chatId, { text: `*AntiBadword:* ${db[chatId].enabled ? '✅ ON' : '❌ OFF'}\n\nUsage:\n.antibadword on\n.antibadword off` }, { quoted: message });
        }

        return await sock.sendMessage(chatId, { text: 'Usage:\n.antibadword on\n.antibadword off\n.antibadword status' }, { quoted: message });

    } catch (error) {
        console.error('Error in antibadword:', error);
        await sock.sendMessage(chatId, { text: '*Error processing antibadword command*' }, { quoted: message });
    }
}

module.exports = antibadwordCommand;
