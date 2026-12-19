<div align="center">
  <img src="assets/icon.png" alt="Lui portrait" width="100">
  <h1>Lui · Your multilingual Windows assistant</h1>
  <p><strong>Teach a routine once. Run it by name. Check the result.</strong></p>
  <p>Hindi · English · Hinglish &nbsp; | &nbsp; Windows x64 &nbsp; | &nbsp; Electron &nbsp; | &nbsp; MIT</p>
  <p><a href="docs/DEMO.md"><strong>Try the Windows demo</strong></a> &nbsp; · &nbsp; <a href="#what-lui-can-do">Explore features</a> &nbsp; · &nbsp; <a href="#run-lui">Quick start</a> &nbsp; · &nbsp; <a href="docs/BUILD.md">Built with Codex</a></p>
</div>

> **“दस मिनट बाद याद दिलाना पानी पीना”** — set a reminder locally.<br>
> **“Notepad kholo aur Chrome kholo”** — open two apps in sequence.<br>
> **“Practice report”** — recall a routine you taught earlier, even after restarting Lui.

## See a routine survive a restart

Imagine you open the same report every morning. Show Lui the two buttons you use, name the routine **Practice report**, and tell it what success looks like.

| What you teach | What Lui does on replay |
| --- | --- |
| **1 · Open reports** | Finds the named Windows button in the active window. |
| **2 · View details** | Reads the controls again and activates the next matching button. |
| **3 · Report ready** | Checks for this exact label before marking the routine complete. |

**We tested this sequence on Windows.** After a fresh launch, Lui loaded the saved routine, activated both buttons and verified the final label. An earlier run stopped when the wrong window was active. [Reproduce it with the included practice app](docs/DEMO.md) without an API key or private account.

<p align="center">
  <img src="media/lui-teach.png" width="700" alt="Teach Lui showing a sample checklist with a manual step and a label check">
  <br><em>Another example in Teach Lui. This GSTR-3B checklist pauses for you to select the period. A live tax portal download hasn't been tested.</em>
</p>

## What Lui can do

### Teach, remember and replay

- **Capture the steps you choose.** Hover over a named control and press **Ctrl + Alt + L**. Finish with **Ctrl + Alt + K**, then review or reorder the steps. Lui remembers control labels, so the window can move between runs.
- **Build your own library.** Keep up to **100 routines** with up to **32 steps each**. Recall them by name from Home or the floating command bar.
- **Combine routines.** Join up to six distinct saved routines with `then`, `phir` or `फिर` within a 64-step plan. If a name is missing, local planning stops before starting a partial sequence.
- **Break down unfamiliar requests.** With your permission, Gemini receives the goal and saved routine names. It can propose up to six parts, select known routines and add manual checkpoints. You review the plan before it runs.
- **Choose how to run it.** Review steps individually or approve a sequence of supported Windows buttons in one window. Automatic replay requires a final label check. **Esc** interrupts the run.

### Speak, type and control your desktop

| Capability | What you can do |
| --- | --- |
| **Offline voice** | Record Hindi or English commands on Windows after a one-time model download. Recognized planner commands run locally. Other speech can return as a draft for review. |
| **Apps and windows** | Open or restore apps, queue a follow-up command, position a window, minimize it or close it. |
| **Web search** | Try `YouTube par lofi music search karo`. Lui can reuse a matching Chrome tab for YouTube or Google searches. |
| **Music controls** | Play or pause, skip tracks, go back, adjust volume or mute through Windows media controls. |
| **Voice shortcuts** | Enable **Hey Lui** for supported wake commands with Windows English US speech support. Use optional Space shortcuts to control a live session. |
| **Live AI** | Connect a compatible provider for spoken replies. With screen sharing enabled, ask Gemini Live to help with a visible control or follow-up action. |

### Plan your day in the language you use

| Try this on Home | Result |
| --- | --- |
| `याद रखो मीटिंग रूम २` | Save a Hindi note. |
| `kal subah 9 baje yaad dilana call home` | Schedule a reminder for tomorrow morning. |
| `remind me weekly at 6 pm to review expenses` | Repeat the reminder every seven days. |
| `set an alarm for 7:30 am daily` | Ring each morning while Lui is running and the PC is awake. |
| `snooze reminder exercise` | Postpone a uniquely named reminder by ten minutes. |
| `morning briefing` | See upcoming reminders, open tasks and completion history. |

| Home · type or speak | My day · review the week |
| --- | --- |
| ![Home prompt and shortcuts](media/lui-home.png) | ![Daily briefing and task history](media/lui-today.png) |

**Planner** holds up to 500 local notes, tasks and reminders. Search them, reopen completed tasks or choose a time for your daily briefing. A movable desktop companion lets you reopen Lui while working in another app.

### Connect your phone and other services

- **Telegram** — pair a dedicated bot with your private chat. Send `/task Buy milk`, `/remind in 10 minutes to drink water` or `/status` while Lui is running. The bot supports planner commands and status only.
- **Calendar and WhatsApp** — turn a reminder into a calendar draft or prepare a WhatsApp message. Review it in the destination app before saving or sending.
- **Optional conversation memory** — retain up to 50 encrypted AI text exchanges locally. Relevant excerpts from up to four earlier exchanges can accompany future prompts. You can disable retrieval or clear the history.

## What works without a cloud AI key?

**On your PC** — Planner, alarms, the daily briefing, local app commands, media controls, offline speech after setup, teaching and supported routine replay. The [practice report](docs/DEMO.md) works entirely locally.

**Connected features** — Web searches, Telegram and online drafts need their respective services. Gemini planning and live AI require a configured provider. Live sessions can transmit microphone audio and screen images. Muting the mic does not stop screen sharing.

Routine names, marked labels and planner entries are plain JSON in your user profile. Keep passwords, OTPs and private identifiers out of them. Handle sign-in, payments and submissions yourself. A visible label cannot verify an account or a downloaded file's contents. [Read the guide](docs/GUIDE.md) for permissions and limits.

## Run Lui

Install **Node.js 24 LTS** and Git on Windows. In PowerShell run

```powershell
git clone https://github.com/Albido101/Lui.git
cd Lui
npm ci
npm start
```

For offline Hindi and English voice, run `npm run setup:voice` once before starting Lui. This downloads and verifies the speech model. The Windows packaging command also runs this step.

Try typing **task Prepare demo** or **नोटपैड खोलो** on Home. The planner and the [practice report](docs/DEMO.md) work without a paid API key. For a packaged build, run `npm run dist:win` on Windows x64. Keep the entire extracted folder together if using the ZIP.

### Development

Run `npm test` for the unit suite and `npm run smoke` on an interactive Windows desktop for an isolated dashboard test. See the [implementation notes](docs/BUILD.md) for design decisions, Codex contributions, limitations and verification.

## About the developer

**[PABITRA CHAKRABORTY](https://github.com/Albido101)**

I’m developing Lui to make everyday computer tasks easier for people who switch between Hindi, English and Hinglish. My favorite part of the project is Teach Lui. You can show the assistant how you open a report, give that routine a name and use it again tomorrow without writing a script.
