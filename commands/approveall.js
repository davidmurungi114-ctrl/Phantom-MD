async function approveallCommand(sock, chatId, message) {
    try {
        if (!chatId.endsWith('@g.us')) {
            return await sock.sendMessage(chatId, { text: '❌ This command only works in groups bro!' }, { quoted: message });
        }

        // Get sender from message itself
        const senderId = message.key.participant || message.key.remoteJid;

        // Check admin - bot + sender
        const metadata = await sock.groupMetadata(chatId);
        const participants = metadata.participants || [];

        const getAdmin = (id) => {
            const p = participants.find(x => x.id === id || x.lid === id);
            return p && (p.admin === 'admin' || p.admin === 'superadmin');
        };

        const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
        const isBotAdmin = participants.some(x => (x.id === botId || x.id.includes(sock.user.id.split(':')[0])) && (x.admin === 'admin' || x.admin === 'superadmin'));
        const isSenderAdmin = getAdmin(senderId);

        // Owner check - change this to your number
        const ownerNumber = '256743647989';
        const isOwner = senderId.includes(ownerNumber);

        if (!isOwner && !isSenderAdmin) {
            return await sock.sendMessage(chatId, { text: '❌ Only group admins or owner can use this!' }, { quoted: message });
        }
        if (!isBotAdmin) {
            return await sock.sendMessage(chatId, { text: '❌ Please make the bot an admin first!' }, { quoted: message });
        }

        if (typeof sock.groupRequestParticipantsList !== 'function' || typeof sock.groupRequestParticipantsUpdate !== 'function') {
            return await sock.sendMessage(chatId, { text: '❌ This WhatsApp connection does not support approving join requests.' }, { quoted: message });
        }

        const requests = await sock.groupRequestParticipantsList(chatId);
        const jids = (requests || []).map((r) => r.jid || r.id).filter(Boolean);

        if (!jids.length) {
            return await sock.sendMessage(chatId, { text: '📭 No pending join requests.' }, { quoted: message });
        }

        const results = await sock.groupRequestParticipantsUpdate(chatId, jids, 'approve');
        const approved = Array.isArray(results) ? results.filter((item) => item.status === '200' || item.status === 200 || item.status === 'success').length : jids.length;

        await sock.sendMessage(chatId, { text: `✅ Processed ${jids.length} pending request(s). Approved: ${approved}.` }, { quoted: message });

    } catch (error) {
        console.error('[approveall]', error);
        await sock.sendMessage(chatId, { text: '❌ Failed to approve pending join requests.' }, { quoted: message });
    }
}

module.exports = approveallCommand;
