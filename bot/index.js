require('dotenv').config();
const { Client, GatewayIntentBits, ActivityType } = require('discord.js');

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error('Missing DISCORD_BOT_TOKEN environment variable.');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.once('ready', () => {
  console.log(`Discord AI Builder bot is online as ${client.user.tag}`);
  client.user.setActivity('Discord AI Builder', { type: ActivityType.Watching });
});

client.on('error', (err) => {
  console.error('Discord client error:', err);
});

client.login(token);
