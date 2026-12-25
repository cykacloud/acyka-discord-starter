import { Database } from 'bun:sqlite';

/** Which channel follows what, and which episodes have been said already. One file beside the bot. */
export function openStore(file = 'bot.sqlite') {
	const db = new Database(file, { create: true, strict: true });
	db.exec(`
		PRAGMA journal_mode = WAL;
		CREATE TABLE IF NOT EXISTS follows (channel TEXT, anime INTEGER, name TEXT NOT NULL, PRIMARY KEY (channel, anime)) WITHOUT ROWID;
		CREATE INDEX IF NOT EXISTS follows_by_anime ON follows (anime);
		CREATE TABLE IF NOT EXISTS said (anime INTEGER, episode INTEGER, PRIMARY KEY (anime, episode)) WITHOUT ROWID;
	`);
	const q = {
		follow: db.query('INSERT INTO follows VALUES ($channel, $anime, $name) ON CONFLICT DO UPDATE SET name = $name'),
		unfollow: db.query('DELETE FROM follows WHERE channel = $channel AND anime = $anime'),
		followed: db.query<{ anime: number; name: string }, { channel: string }>('SELECT anime, name FROM follows WHERE channel = $channel ORDER BY name'),
		followers: db.query<{ channel: string }, { anime: number }>('SELECT channel FROM follows WHERE anime = $anime'),
		forget: db.query('DELETE FROM follows WHERE channel = $channel'),
		say: db.query('INSERT OR IGNORE INTO said VALUES ($anime, $episode)'),
		quiet: db.query<unknown, []>('SELECT 1 FROM said LIMIT 1')
	};
	return {
		follow: (channel: string, anime: number, name: string) => void q.follow.run({ channel, anime, name }),
		unfollow: (channel: string, anime: number) => void q.unfollow.run({ channel, anime }),
		followed: (channel: string) => q.followed.all({ channel }),
		followers: (anime: number) => q.followers.all({ anime }).map((row) => row.channel),
		/** The channel is gone, or the bot was thrown out of it. */
		forget: (channel: string) => void q.forget.run({ channel }),
		/** `true` the first time an episode is said, and never again. */
		first: (anime: number, episode: number) => q.say.run({ anime, episode }).changes > 0,
		/** Nothing has been said yet: this is the first start. */
		get fresh() {
			return q.quiet.get() === null;
		}
	};
}
export type Store = ReturnType<typeof openStore>;
