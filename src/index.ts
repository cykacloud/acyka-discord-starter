import { Acyka } from '@acyka/api';
import { Client, Events, GatewayIntentBits, MessageFlags, OAuth2Scopes, PermissionFlagsBits } from 'discord.js';
import { hook, look, type Tell } from './aired';
import { act, airedMessage, commands, suggest } from './bot';
import { openStore } from './store';
import { langOf, wordsFor } from './words';

const { BOT_TOKEN, ACYKA_ID, ACYKA_SECRET, ACYKA_WEBHOOK_SECRET, DATABASE = 'bot.sqlite', PORT = '3000' } = process.env;
if (!BOT_TOKEN) {
	console.error('Put the token of your bot in .env, as BOT_TOKEN. See .env.example.');
	process.exit(1);
}

const acyka = new Acyka(ACYKA_ID && ACYKA_SECRET ? { clientId: ACYKA_ID, clientSecret: ACYKA_SECRET } : {});
const store = openStore(DATABASE);
// commands need nothing else: the bot does not read what people write
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.on(Events.InteractionCreate, async (interaction) => {
	try {
		if (interaction.isAutocomplete()) await suggest(interaction, acyka, store);
		else if (interaction.isChatInputCommand()) await act(interaction, acyka, store);
	} catch (error) {
		console.error(error);
		if (!interaction.isChatInputCommand()) return;
		const said = { content: wordsFor(langOf(interaction.locale)).broken };
		await (interaction.deferred ? interaction.editReply(said) : interaction.reply({ ...said, flags: MessageFlags.Ephemeral })).catch(() => {});
	}
});

const tell: Tell = async (channel, anime, episode) => {
	const place = await client.channels.fetch(channel);
	if (place?.isSendable()) await place.send(airedMessage(anime, episode, langOf('guild' in place ? place.guild.preferredLocale : null)));
};

client.once(Events.ClientReady, async (ready) => {
	await ready.application.commands.set(commands);
	console.log(`${ready.user.tag} is here. Add it to a server:`);
	console.log(client.generateInvite({ scopes: [OAuth2Scopes.Bot, OAuth2Scopes.ApplicationsCommands], permissions: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks] }));

	if (ACYKA_WEBHOOK_SECRET) {
		const hear = hook(acyka, store, tell, ACYKA_WEBHOOK_SECRET);
		Bun.serve({ port: Number(PORT), routes: { '/acyka': { POST: hear } }, fetch: () => new Response(null, { status: 404 }) });
		console.log(`waiting for episodes on :${PORT}/acyka`);
	} else {
		const again = () => look(acyka, store, tell).catch((error) => console.error('could not look at the schedule', error));
		await again();
		setInterval(again, 5 * 60_000);
		console.log('asking about episodes every five minutes');
	}
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void client.destroy().then(() => process.exit(0)));
await client.login(BOT_TOKEN);
