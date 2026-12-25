/** Everything the bot says, in the two languages it knows. */
const en = {
	today: 'Airing today',
	quiet: 'Nothing airs today.',
	out: 'out',
	nothing: 'Nothing found. Try another spelling.',
	episodes: (n: number | null) => (n ? `${n} ep.` : 'still airing'),
	open: 'Open on Acyka',
	watch: 'Watch',
	followed: (name: string) => `This channel will hear about new episodes of **${name}**.`,
	unfollowed: (name: string) => `This channel will not hear about **${name}** any more.`,
	following: 'This channel follows',
	empty: 'This channel follows nothing yet. Try `/follow`.',
	aired: (n: number) => `Episode ${n} is out`,
	broken: 'Acyka did not answer. Try again in a minute.'
};
const ru: typeof en = {
	today: 'Сегодня выходит',
	quiet: 'Сегодня ничего не выходит.',
	out: 'вышла',
	nothing: 'Ничего не нашлось. Попробуй написать иначе.',
	episodes: (n) => (n ? `${n} эп.` : 'ещё выходит'),
	open: 'Открыть на Acyka',
	watch: 'Смотреть',
	followed: (name) => `Напишу в этот канал, когда выйдет новая серия «${name}».`,
	unfollowed: (name) => `Больше не буду писать сюда о «${name}».`,
	following: 'Этот канал следит за',
	empty: 'Этот канал пока ни за чем не следит. Попробуй `/follow`.',
	aired: (n) => `Вышла серия ${n}`,
	broken: 'Acyka не ответила. Попробуй через минуту.'
};

export type Lang = 'EN' | 'RU';
export const langOf = (locale?: string | null): Lang => (/^(ru|uk)/.test(locale ?? '') ? 'RU' : 'EN');
export const wordsFor = (lang: Lang) => (lang === 'RU' ? ru : en);
