# English Quest Studio 双语工作室

A bilingual (English and Mandarin) lesson studio for Malaysian Forms 1 to 5. One teacher makes a story once, and the studio turns it into a storyboard, comic, animated comic, animation, quiz and 30-minute lesson. The class unlocks each format with discipline points.

| Page | Who | What it does |
|---|---|---|
| `/` | Teacher, password | The studio |
| `/points` | Teacher, password | Phone screen: points, levels, what the class screen shows |
| `/class/<code>` | Pupils, no sign-in | Reads one class: its points, level and approved lessons. It cannot change anything |

## Set up on Cloudflare (free plan)

1. This repository can be public or private. Anyone can read a public one, including the weekly plan and curriculum text in `js/`. Passwords and keys are never stored here.
2. In the Cloudflare dashboard open **Workers & Pages**, choose **Create application**, connect GitHub, pick this repository, keep the name `studio-english-practical`, and press **Save and Deploy**. The database is made for you.
3. Open the new Worker, then **Settings**, then **Variables and Secrets**. Add a **Secret** named `TEACHER_PASSWORD` with at least 10 characters.
4. Open the Worker's address and sign in.
5. In **Usage and limits**, press **Add my key** and paste your Gemini key from <https://aistudio.google.com/apikey>. Set a budget with Google too. Text costs very little. Google voices, music and video clips are optional: the price is shown before each one, and nothing starts by itself. Everything together stops at RM100 a month, RM25 of it for voices, music and video, until you change it in **Usage and limits**.
6. In **Classes and points**, press **Add one class for each form**. Open each classroom link on the classroom screen, and open `/points` on your phone.

Later pushes to `main` deploy by themselves. If Cloudflare says the project is disconnected from Git, open **Settings**, **Builds**, **Manage**, add this repository to the list, and press **Save**. Changing `TEACHER_PASSWORD` signs everyone out, and you must paste the AI key again, because the key is locked with the password.

Never put a key or password in the repository or in a chat.

## Automatic lessons

In **Automatic lessons**, Gemini goes through the weekly plan by itself: one story and one slide deck for each lesson, checked against its topic, the official standards, the level and the Mandarin, and corrected. Comic panels are measured, so that bubbles stay off faces and inside the picture. What still fails is listed under **Needs your eye**. It runs in one open studio tab, goes on from the same place after the tab is closed, and stops with an alert at the ringgit you set or when your Gemini credit runs out. Requests are not limited; only money is. Everything stays a draft.

## Materials planner connection

The teacher's materials planner is a separate Google Apps Script app. `/planner/<private link>` lets Claude start, pause and check its runs (`worker/planner.js`). The planner makes the link under **System Settings**, **Connect Claude**, and checks the key itself. This server stores nothing about it.

## Backup

Settings and backup has a monthly copy to your own Google Drive (a small script that you paste into Google once), a download button and a restore button. The script holds a private address: do not share it.

## Run it on your computer

```
npm install
cp .dev.vars.example .dev.vars     # then change the password
npm run dev
```

## Tests

```
npm test                            # rules, slides and slide maker
npm run dev:test                    # in one window
npm run test:server                 # in another, with an empty local database
```

The server tests use a stand-in for Gemini, so they cost nothing.

## Documents

- [Architecture, data and API](docs/ARCHITECTURE.md)
- [Slides](docs/SLIDES.md)
- [What is built, and what is not](docs/ROADMAP.md)
