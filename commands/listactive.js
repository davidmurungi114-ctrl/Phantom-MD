const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'listactive',
  alias: ['active', 'topactive', 'top'],
  category: 'Group',
  desc: 'Show ALL members in group with their message counts',
  async execute(sock, msg, args) {
    try {
      const from = msg.key.remoteJid;
      const isGroup = from.endsWith('@g.us');
      if (!isGroup) {
        return await sock.sendMessage(from, { text: '❌ This command only works in groups bro!' }, { quoted: msg });
      }

      // 1. Load messageCount file
      const dbPath = path.join(__dirname, '../database/messageCount.json');
      let db = { messageCount: {} };
      if (fs.existsSync(dbPath)) {
        db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
      }

      const groupCounts = db.messageCount?.[from] || {};

      // 2. Get ALL members
      const metadata = await sock.groupMetadata(from);
      const allMembers = metadata.participants;

      // 3. Helper: get count even if ID format is different
      // WhatsApp saves as 123@lid but group shows 123@s.whatsapp.net - so we match by NUMBER only
      const getCount = (member) => {
        const num1 = (member.id || '').split('@')[0];
        const num2 = (member.lid || '').split('@')[0];
        const phone = member.phoneNumber ? member.phoneNumber.replace(/[^0-9]/g, '') : '';

        for (const key in groupCounts) {
          const keyNum = key.split('@')[0];
          if (keyNum === num1 || keyNum === num2 || keyNum === phone) {
            return groupCounts[key];
          }
        }
        return 0;
      };

      // 4. Build list for ALL members
      let list = allMembers.map((member) => {
        const count = getCount(member);
        const name = member.notify || member.name || (member.id || '').split('@')[0];
        return { name, count };
      });

      // 5. Sort highest to lowest
      list.sort((a, b) => b.count - a.count);

      // 6. Build message
      let text = `🏆 *ALL ACTIVE MEMBERS*\n`;
      text += `📊 Group: ${metadata.subject}\n`;
      text += `👥 Total Members: ${list.length}\n`;
      text += `━━━━━━━━━━━━━━━━━━\n\n`;

      list.forEach((user, i) => {
        const position = i + 1;
        let medal = '';
        if (position === 1) medal = '🥇';
        if (position === 2) medal = '🥈';
        if (position === 3) medal = '🥉';
        // Only people with 0 get the sleep emoji
        if (user.count === 0) {
          text += `(${position}) 😴 ${user.name} - 0 messages\n`;
        } else {
          text += `(${position}) ${medal} ${user.name} - ${user.count} messages\n`;
        }
      });

      text += `\n━━━━━━━━━━━━━━━━━━\n`;
      text += `Total messages: ${list.reduce((a, b) => a + b.count, 0)}`;

      await sock.sendMessage(from, { text }, { quoted: msg });

    } catch (e) {
      console.log('listactive error:', e);
      await sock.sendMessage(msg.key.remoteJid, { text: '❌ Error loading active list bro, try again!' }, { quoted: msg });
    }
  }
};
