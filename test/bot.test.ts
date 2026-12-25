import type { Airing, AnimeCard } from '@acyka/api';
import { expect, test } from 'bun:test';
import { announce, look, type Tell } from '../src/aired';
import { act, airedMessage, commands, suggest } from '../src/bot';
import { openStore } from '../src/store';

const frieren = {
	id: 'VGl0bGU6NTI5OTE',
	shikimoriId: 52991,
	url: 'https://acyka.cc/title/52991',
	name: 'Frieren *the slayer*',
	originalName: 'Sousou no Frieren',
	poster: 'https://example.com/frieren.jpg',
	year: 2023,
	episodes: 28,
	score: { value: 9.1 }
} as AnimeCard;
const today = new Date().toISOString().slice(0, 10);
const airing = (episode: number, available: boolean): Airing => ({ episode, date: today, at: null, aired: available, available, anime: frieren });

function setup(week: Airing[] = []) {
	const store = openStore(':memory:');
	const acyka = {
		week,
		schedule: async () => acyka.week,
		anime: async () => frieren as never,
		search: async ({ text }: { text: string }) => ({ text, animes: text === 'nothing' ? [] : [frieren], characters: [], people: [] })
	};
	const said: any[] = [];
	/** Somebody types a command, and what the bot answers is put down in `said`. */
	const type = async (commandName: string, name = '', locale = 'en-US') => {
		const answer = async (what: any) => void said.push(typeof what === 'string' ? { content: what } : JSON.parse(JSON.stringify(what)));
		const interaction = { commandName, channelId: '1290000000000000001', locale, options: { getString: () => name, getFocused: () => name }, reply: answer, editReply: answer, respond: answer, deferReply: async () => {} };
		await act(interaction as never, acyka, store);
		return said.at(-1);
	};
	const typing = async (commandName: string, name: string) => {
		let shown: any[] = [];
		await suggest({ commandName, channelId: '1290000000000000001', locale: 'en-US', options: { getFocused: () => name }, respond: async (what: any[]) => (shown = what) } as never, acyka, store);
		return shown;
	};
	return { store, acyka, type, typing };
}

test('an anime is a card with the way to it', async () => {
	const { type } = setup();
	const { embeds, components } = await type('anime', 'frieren');
	expect(embeds[0]).toMatchObject({ title: frieren.name, url: frieren.url, thumbnail: { url: frieren.poster } });
	expect(components[0].components[0]).toMatchObject({ label: 'Open on Acyka', url: frieren.url });
	expect((await type('anime', 'nothing', 'ru')).content).toContain('Ничего не нашлось');
});

test('a channel follows, says what it follows, and stops', async () => {
	const { type, typing, store } = setup();
	expect((await type('follow', '#52991')).content).toContain('Frieren \\*the slayer\\*');
	expect(store.followers(52991)).toEqual(['1290000000000000001']);
	expect((await type('following')).content).toContain('- Frieren');
	expect(await typing('unfollow', 'fri')).toEqual([{ name: frieren.name, value: '#52991' }]);
	expect(await typing('unfollow', 'bleach')).toEqual([]);
	await type('unfollow', '#52991');
	expect((await type('following')).content).toContain('follows nothing yet');
});

test('what somebody types is looked for, and a choice carries its number', async () => {
	const { typing } = setup();
	expect(await typing('anime', 'fri')).toEqual([{ name: 'Frieren *the slayer* (2023)', value: '#52991' }]);
	expect(await typing('anime', '')).toEqual([]);
});

test('what airs today', async () => {
	const { type } = setup([airing(12, true), { ...airing(13, false), date: '2001-01-01' }]);
	const { embeds } = await type('today');
	expect(embeds[0].description).toContain(', 12 (out)');
	expect(embeds[0].description).not.toContain('13');
	expect((await setup().type('today')).content).toContain('Nothing airs');
});

test('an episode is said once, the first start is quiet, and a lost channel is forgotten', async () => {
	const { store, acyka } = setup([airing(11, true), airing(12, false)]);
	const told: [string, number][] = [];
	const tell: Tell = async (channel, _, episode) => {
		if (channel === 'gone') throw { code: 10003 };
		told.push([channel, episode]);
	};
	store.follow('here', 52991, 'Frieren');
	store.follow('gone', 52991, 'Frieren');
	await look(acyka, store, tell);
	expect(told).toEqual([]);
	acyka.week = [airing(11, true), airing(12, true)];
	await look(acyka, store, tell);
	await look(acyka, store, tell);
	expect(told).toEqual([['here', 12]]);
	expect(store.followers(52991)).toEqual(['here']);
	await announce(store, tell, 13, frieren);
	expect(told).toHaveLength(2);
});

test('only who manages channels may make one follow', () => {
	const rights = Object.fromEntries(commands.map((one) => [one.name, one.default_member_permissions]));
	expect(rights).toMatchObject({ follow: '16', unfollow: '16' });
	expect(rights.anime ?? null).toBeNull();
	expect(JSON.stringify(airedMessage(frieren, 12, 'EN'))).toContain('https://acyka.cc/title/52991/watch/12');
});
