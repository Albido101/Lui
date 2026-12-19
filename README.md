<div align="center">
  <img src="assets/icon.png" alt="Lui portrait" width="112">
  <h1>Lui</h1>
  <p><strong>Teach a desktop routine once. Ask for it again in your own words.</strong></p>
  <p>Windows x64 &nbsp; · &nbsp; Hindi, English and Hinglish &nbsp; · &nbsp; Electron &nbsp; · &nbsp; MIT</p>
  <p><a href="#run-lui">Quick start</a> &nbsp; / &nbsp; <a href="docs/DEMO.md">Try the demo</a> &nbsp; / &nbsp; <a href="docs/GUIDE.md">User guide</a> &nbsp; / &nbsp; <a href="docs/BUILD.md">Inside the project</a></p>
</div>

You can say **“दस मिनट बाद याद दिलाना पानी पीना”** to set a reminder, or teach Lui which buttons open a report. A saved routine remembers control names. Moving the window does not change what those names mean.

![Lui showing a saved routine with a manual checkpoint and a verification step](media/lui-teach.png)

### Run Lui

Install **Node.js 24 LTS** and Git on Windows. In PowerShell run

```powershell
git clone https://github.com/Albido101/Lui.git
cd Lui
npm ci
npm start
```

For offline Hindi and English voice, run `npm run setup:voice` once before starting Lui. This downloads and verifies the speech model. The Windows packaging command also runs this step.

Try typing **task Prepare demo** or **नोटपैड खोलो** on Home. The planner and the [practice report](docs/DEMO.md) work without a paid API key. For a packaged build, run `npm run dist:win` on Windows x64. Keep the entire extracted folder together if using the ZIP.

### What to try

| Goal | How Lui handles it |
| --- | --- |
| Remember a task | Enter a reminder by text or use the offline Hindi microphone on Windows. Planner keeps it locally. |
| Teach a workflow | Hover over a named control and press **Ctrl + Alt + L**. Review the captured steps with **Ctrl + Alt + K**. |
| Replay a routine | Ask for it by name. Review the proposed steps and start. Supported Windows buttons can run as a sequence with a final label check. |
| Break down a new request | Combine known routines with `then` or `phir`. Optional Gemini planning can select saved routines and add manual checkpoints. |
| Add a task from a phone | Pair your own dedicated Telegram bot in Connections. A paired private chat can use `/task`, `/remind` and `/status`. |

| Home | My day |
| --- | --- |
| ![Home prompt and shortcuts](media/lui-home.png) | ![Daily briefing and task history](media/lui-today.png) |

### What stays under your control

Teaching captures marked labels. Avoid private names, passwords and IDs. Local routines and planner entries are plain JSON in the user profile. Optional Gemini planning sends the goal and routine titles to Google after confirmation. Telegram polls while the app is running. Live cloud voice and screen assistance have separate permissions.

Automatic replay is limited to supported native controls in one window. It needs an explicit start and a final visible check. **Esc** interrupts a run. Sign-in, financial choices and submissions should stay manual. A visible label cannot prove that the correct account was selected or a file was downloaded.

### Development

Run `npm test` for the unit suite and `npm run smoke` on an interactive Windows desktop for an isolated dashboard test. See the [implementation notes](docs/BUILD.md) for design decisions, Codex contributions, limitations and verification.

### Credits

Lui is a derivative of [Jiwa](https://github.com/AryaBandhu/jiwa) by Aryabandhu and Yashu Developer, built on work by Saad Kamal and Opensky contributors. The original [MIT notices](LICENSE) are preserved. Offline speech includes [ggml](offline-win/LICENSE) and [Whisper model](offline-win/MODEL-LICENSE) notices.
