import type { Acyka, AnimeCard } from '@acyka/api';
import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	EmbedBuilder,
	escapeMarkdown,
	MessageFlags,
	PermissionFlagsBits,
	SlashCommandBuilder,
	type AutocompleteInteraction,
	type ChatInputCommandInteraction
} from 'discord.js';
import type { Store } from './store';
import { langOf, wordsFor, type Lang } from './words';

const VIOLET = 0x7e31ff;

const named = (about: string, aboutRu: string) => (option: import('discord.js').SlashCommandStringOption) =>
	option.setName('name').setDescription(about).setDescriptionLocalization('ru', aboutRu).setRequired(true).setAutocomplete(true);

/** What Discord shows after a slash. Following changes a channel for everybody, so it takes a right to do that. */
export const commands = [
	new SlashCommandBuilder().setName('anime').setDescription('Find an anime').setDescriptionLocalization('ru', 'Найти аниме').addStringOption(named('Its name', 'Название')),
	new SlashCommandBuilder().setName('today').setDescription('What airs today').setDescriptionLocalization('ru', 'Что выходит сегодня'),
	new SlashCommandBuilder()
		.setName('follow')
		.setDescription('Say in this channel when an episode is out')
		.setDescriptionLocalization('ru', 'Писать в этот канал, когда выходит серия')
		.setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
		.addStringOption(named('Its name', 'Название')),
	new SlashCommandBuilder()
		.setName('unfollow')
		.setDescription('Stop saying it')
		.setDescriptionLocalization('ru', 'Больше не писать')
		.setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
		.addStringOption(named('Its name', 'Название')),
	new SlashCommandBuilder().setName('following').setDescription('What this channel follows').setDescriptionLocalization('ru', 'За чем следит этот канал')
].map((command) => command.toJSON());

const button = (label: string, url: string) => new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(label).setURL(url));

export function animeMessage(anime: AnimeCard, lang: Lang) {
	const w = wordsFor(lang);
	const facts = [anime.year, w.episodes(anime.episodes), anime.score.value && `★ ${anime.score.value.toFixed(1)}`].filter(Boolean).join('  ');
	const embed = new EmbedBuilder().setColor(VIOLET).setTitle(anime.name.slice(0, 256)).setURL(anime.url).setDescription([anime.originalName && escapeMarkdown(anime.originalName), facts].filter(Boolean).join('\n\n')).setThumbnail(anime.poster);
	return { embeds: [embed], components: [button(w.open, anime.url)] };
}

/** An episode that has just come out. */
export function airedMessage(anime: AnimeCard, episode: number, lang: Lang) {
	const w = wordsFor(lang);
	const embed = new EmbedBuilder().setColor(VIOLET).setTitle(anime.name.slice(0, 256)).setURL(anime.url).setDescription(w.aired(episode)).setImage(anime.poster);
	return { embeds: [embed], components: [button(w.watch, `${anime.url}/watch/${episode}`)] };
}

type Api = Pick<Acyka, 'search' | 'schedule' | 'anime'>;

/** A choice from the list under the field carries a number; whoever typed past it sent a name. */
async function chosen(acyka: Api, given: string, lang: Lang): Promise<AnimeCard | undefined> {
	return /^#\d+$/.test(given) ? acyka.anime({ shikimoriId: Number(given.slice(1)), lang }) : (await acyka.search({ text: given, lang })).animes[0];
}

/** The list Discord shows while somebody is still typing. It waits three seconds and no more. */
export async function suggest(interaction: AutocompleteInteraction, acyka: Api, store: Store) {
	const typed = interaction.options.getFocused().trim();
	const lang = langOf(interaction.locale);
	const choice = (name: string, id: number) => ({ name: name.slice(0, 100), value: `#${id}` });
	if (interaction.commandName === 'unfollow') {
		const all = store.followed(interaction.channelId).filter((one) => one.name.toLowerCase().includes(typed.toLowerCase()));
		return interaction.respond(all.slice(0, 25).map((one) => choice(one.name, one.anime)));
	}
	const found = typed ? (await acyka.search({ text: typed, lang })).animes : [];
	return interaction.respond(found.slice(0, 25).map((anime) => choice([anime.name, anime.year && `(${anime.year})`].filter(Boolean).join(' '), anime.shikimoriId)));
}

export async function act(interaction: ChatInputCommandInteraction, acyka: Api, store: Store) {
	const lang = langOf(interaction.locale);
	const w = wordsFor(lang);
	const channel = interaction.channelId;

	if (interaction.commandName === 'following') {
		const followed = store.followed(channel);
		const text = followed.length ? `**${w.following}**\n${followed.map((one) => `- ${escapeMarkdown(one.name)}`).join('\n')}` : w.empty;
		return interaction.reply({ content: text.slice(0, 2000), flags: MessageFlags.Ephemeral });
	}

	// the api is asked from here on, and Discord wants an answer sooner than that may take
	await interaction.deferReply();
	if (interaction.commandName === 'today') {
		const day = new Date().toISOString().slice(0, 10);
		const airing = (await acyka.schedule({ lang })).filter((one) => one.date === day && one.anime).slice(0, 25);
		if (!airing.length) return interaction.editReply(w.quiet);
		const lines = airing.map(({ anime, episode, available }) => `[${escapeMarkdown(anime!.name)}](${anime!.url}), ${episode}${available ? ` (${w.out})` : ''}`);
		return interaction.editReply({ embeds: [new EmbedBuilder().setColor(VIOLET).setTitle(w.today).setDescription(lines.join('\n').slice(0, 4096))] });
	}

	const anime = await chosen(acyka, interaction.options.getString('name', true), lang);
	if (!anime) return interaction.editReply(w.nothing);
	if (interaction.commandName === 'follow') {
		store.follow(channel, anime.shikimoriId, anime.name);
		return interaction.editReply(w.followed(escapeMarkdown(anime.name)));
	}
	if (interaction.commandName === 'unfollow') {
		store.unfollow(channel, anime.shikimoriId);
		return interaction.editReply(w.unfollowed(escapeMarkdown(anime.name)));
	}
	return interaction.editReply(animeMessage(anime, lang));
}
