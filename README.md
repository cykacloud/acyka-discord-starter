<div align="center">

<img src="assets/banner.svg" width="100%" alt="Acyka discord-starter: the same bot, for a server channel" />

**A Discord bot that finds anime and says when an episode is out.**

Three hundred lines of TypeScript to make your own from, on [discord.js](https://discord.js.org) and the [Acyka API](https://acyka.dev).

[**acyka.dev**](https://acyka.dev) · [the API](https://acyka.dev/en/api) · [webhooks](https://acyka.dev/en/webhooks)

</div>

<p align="center"><img src="assets/chat.webp" width="900" alt="The bot in a channel: a card of an anime, a channel that follows it, and an episode that has just come out" /></p>

## Start it

You need [Bun](https://bun.sh) and a bot from the [Discord developer portal](https://discord.com/developers/applications):
make an application there and copy the token from its page “Bot”.

```bash
cp .env.example .env     # put the token in it
bun install
bun start                # prints the link that adds the bot to a server
```

That is all: the catalogue answers with no keys, and the bot asks Discord for no
privileged intents, because it does not read what people write.

| Command | |
|---|---|
| `/anime` | a card, with the names offered while you type |
| `/today` | what airs today, and what is out already |
| `/follow`, `/unfollow` | say in this channel when an episode is out; for those who manage channels |
| `/following` | what this channel follows |

The commands are in English and Russian, whichever the person's Discord is in.

## How it hears about episodes

**Without anything**, it looks at the week's schedule every five minutes. That is enough
for a bot on your own computer.

**With a webhook**, Acyka tells it the moment an episode can be watched. Make an
application in the [console](https://console.acyka.dev/new), add a webhook to
`https://your.address/acyka` with the event `episode.aired`, and put its secret in `.env`
as `ACYKA_WEBHOOK_SECRET`.

Either way an episode is said once, even if the bot was restarted in between.

## Where things are

| File | |
|---|---|
| [`src/bot.ts`](src/bot.ts) | the commands and what they answer |
| [`src/aired.ts`](src/aired.ts) | how it learns about an episode, and which channels it tells |
| [`src/store.ts`](src/store.ts) | which channel follows what, in one SQLite file |
| [`src/words.ts`](src/words.ts) | everything it says, in English and Russian |
| [`src/index.ts`](src/index.ts) | puts them together and starts |

`bun test` talks to the bot without Discord and without Acyka.

## Put it on a server

```bash
docker build -t my-bot .
docker run -d --restart unless-stopped --env-file .env -v my-bot:/data my-bot
```

## Others like it

| | |
|---|---|
| [acyka-card](https://github.com/cykacloud/acyka-card) | What you are watching, on your README |
| [acyka-telegram-starter](https://github.com/cykacloud/acyka-telegram-starter) | A Telegram bot, TypeScript |
| [acyka-web-starter](https://github.com/cykacloud/acyka-web-starter) | A page with no server, TypeScript |
| [acyka-terminal](https://github.com/cykacloud/acyka-terminal) | A command line, Python |
| [acyka-apple-login](https://github.com/cykacloud/acyka-apple-login) | Signing in on iPhone, iPad and Mac, Swift |
| [acyka-android-login](https://github.com/cykacloud/acyka-android-login) | Signing in on Android, Kotlin |
| [acyka-sdk](https://github.com/cykacloud/acyka-sdk) | The API itself in six languages |

MIT. Take it, rename it, and make it yours.
