# Gurmukhi Quest

A reading adventure for kids learning Gurmukhi. Ten lands on a map. Level 1, Village Gate, is playable. Lands 2 to 10 stay locked until Village Gate is cleared, and only Mango Orchard unlocks after that. Its lessons are not built yet.

Kids do not need email or a password. A teacher makes a class, shares a four letter code, and the kid's device remembers that class. Next time they tap their name or add a new nickname and a character. There is no picture password and no PIN.

## Demo mode (Vercel preview)

If `DATABASE_URL` is not set, the app runs in demo mode. That is enough for the Vercel preview to work before a database is connected.

Demo mode keeps the whole class in signed cookies in **this browser**. A class you create does not sync to a phone or another computer. A banner on the page says so.

The preview also has a built-in class code, `TEST`. It works on any browser while demo mode is on, with no teacher signup. Enter `TEST` to see four sample readers, or add your own name. On the teacher login screen, **View demo dashboard** opens that same class. Progress stays in the browser you are using. `TEST` is not special once `DATABASE_URL` is set.

## Real saving

Set both of these in the Vercel project (Preview and Production), then redeploy. The Neon integration from the Vercel Marketplace usually creates `DATABASE_URL` for you. Use the pooled Postgres URL.

| Name | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | yes, for real saving | Postgres connection string. Neon pooled URL is the right one. |
| `AUTH_SECRET` | yes, whenever `DATABASE_URL` is set | Long random string used to hash session tokens. `openssl rand -base64 32` |

If `DATABASE_URL` is set and `AUTH_SECRET` is missing or shorter than 16 characters, the app refuses to start that mode. Do not commit either value. `.env.example` lists the names with empty values.

Switching from demo mode to a database starts a fresh class. Demo cookies are ignored once `DATABASE_URL` is set.

## Local setup

```bash
npm install
npm run dev
```

Open http://localhost:3000. No env vars are required.

```bash
npm test
npm run build
```

## How a class works

1. Teacher signs up with email and a password, and names the class.
2. Copy the class code from the dashboard.
3. On the same browser in demo mode, or any device once a database is connected, the kid enters the code.
4. They tap their name, or add a nickname, an egg, and a look.
5. Village Gate teaches ੳ ਅ ੲ ਸ ਹ ਕ ਖ ਗ ਘ ਙ in short sessions, then Sound Pop and Letter Catch, then a 10 question check.
6. 8 out of 10 on the check opens Mango Orchard, hatches the egg, and opens a mystery chest. Missed letters come back more often and show on the teacher dashboard.

## Letter audio

Files live in `public/audio/letters/<id>.mp3`. The shipped files are **placeholders**, not native classroom recordings. They were made with gTTS, language code `pa` (Punjabi), speaking the letter name. Microsoft edge-tts had no `pa-IN` voice in the catalog used here.

Replace each file and keep the file name. See [docs/audio.md](docs/audio.md).

| File | Letter | Name |
| --- | --- | --- |
| oora.mp3 | ੳ | ਊੜਾ |
| aira.mp3 | ਅ | ਐੜਾ |
| eeri.mp3 | ੲ | ਈੜੀ |
| sussa.mp3 | ਸ | ਸੱਸਾ |
| haha.mp3 | ਹ | ਹਾਹਾ |
| kakka.mp3 | ਕ | ਕੱਕਾ |
| khukha.mp3 | ਖ | ਖੱਖਾ |
| gagga.mp3 | ਗ | ਗੱਗਾ |
| ghugga.mp3 | ਘ | ਘੱਘਾ |
| nganga.mp3 | ਙ | ਙੰਙਾ |

Regenerate the placeholders with `npm run audio:placeholders` if Python and `gTTS` are installed.

## Security

See [docs/SECURITY.md](docs/SECURITY.md) and [SECURITY.md](SECURITY.md).

## Fonts

Noto Sans Gurmukhi, Fraunces, and Outfit, via Fontsource, under the SIL Open Font License.
