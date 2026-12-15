const fs = require('fs');
const path = require('path');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

async function groupeditCommand(sock, chatId, message) {
    try {
        if (!chatId.endsWith('@g.us')) {
            return await sock.sendMessage(chatId, { text: '❌ Only in groups bro!' }, { quoted: message });
        }

        // Get text + command name
        const body = message.message?.extendedTextMessage?.text || message.message?.conversation || '';
        const parts = body.trim().split(/\s+/);
        const cmd = parts[0].toLowerCase().replace(/^\./, '');
        const args = parts.slice(1);
        const text = args.join(' ').trim();

        // ---------- 1. SET GROUP DESC ----------
        if (cmd === 'setgdesc' || cmd === 'setgroupdesc') {
            if (!text) return await sock.sendMessage(chatId, { text: 'Usage: .setgdesc <description>' }, { quoted: message });
            try {
                await sock.groupUpdateDescription(chatId, text);
                return await sock.sendMessage(chatId, { text: '✅ Group description updated.' }, { quoted: message });
            } catch (e) {
                return await sock.sendMessage(chatId, { text: '❌ Failed! Make bot admin first!' }, { quoted: message });
            }
        }

        // ---------- 2. SET GROUP NAME ----------
        if (cmd === 'setgname' || cmd === 'setgroupname') {
            if (!text) return await sock.sendMessage(chatId, { text: 'Usage: .setgname <new name>' }, { quoted: message });
            try {
                await sock.groupUpdateSubject(chatId, text);
                return await sock.sendMessage(chatId, { text: '✅ Group name updated.' }, { quoted: message });
            } catch (e) {
                return await sock.sendMessage(chatId, { text: '❌ Failed! Make bot admin first!' }, { quoted: message });
            }
        }

        // ---------- 3. SET GROUP PHOTO ----------
        if (cmd === 'setgpp' || cmd === 'setgroupprofile' || cmd === 'setgrouppp') {
            const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
            const imageMessage = quoted?.imageMessage || quoted?.stickerMessage;
            if (!imageMessage) return await sock.sendMessage(chatId, { text: 'Reply to an image with .setgpp' }, { quoted: message });
            try {
                const stream = await downloadContentFromMessage(imageMessage, 'image');
                let buffer = Buffer.from([]);
                for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

                const tmpDir = path.join(process.cwd(), 'tmp');
                if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
                const imgPath = path.join(tmpDir, `gpp_${Date.now()}.jpg`);
                fs.writeFileSync(imgPath, buffer);

                await sock.updateProfilePicture(chatId, { url: imgPath });
                try { fs.unlinkSync(imgPath); } catch {}
                return await sock.sendMessage(chatId, { text: '✅ Group profile photo updated.' }, { quoted: message });
            } catch (e) {
                return await sock.sendMessage(chatId, { text: '❌ Failed! Make bot admin first!' }, { quoted: message });
            }
        }

    } catch (error) {
        console.error('Error in groupedit:', error);
        await sock.sendMessage(chatId, { text: '❌ Error bro, try again!' }, { quoted: message });
    }
}

module.exports = groupeditCommand;
