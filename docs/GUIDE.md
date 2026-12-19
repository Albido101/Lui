<img src="assets/icon.png" width="104" alt="Lui" />

# Lui 0.8.1

Lui is a desktop assistant for Hindi, English and Hinglish. Use the Home prompt for local commands and Planner, or connect a model for live voice and screen assistance.

![Lui dashboard](../media/lui-home.png)

## Start on Windows

Extract the entire portable ZIP and open **Lui.exe** inside the extracted folder. Keep the supporting files beside the executable. This local build is unsigned.

1. Try **Notepad kholo**, **नोटपैड खोलो**, or **YouTube par lofi music search karo**.
2. Use **Planner** for local tasks, notes and reminders. No API key is required.
3. For AI assistance, open **Connections** to choose a provider. For spoken responses, choose a compatible live model and enable voice replies in **Voice**.
4. On Windows, enable **Hey Lui** in Voice. Local wake shortcuts have a limited vocabulary. The older **Hey Jiwa** phrase also works. Local Windows dictation uses English speech recognition. Live voice depends on the selected provider.
5. Press **Esc** or **Stop** to interrupt automation. Review the permissions in **Connections → Approvals**.

## Teach Lui

Choose **Teach Lui** or enter `teach Download GSTR-3B` on Home. Give the routine a short name you will remember. The GSTR-3B example is a checklist. It has no connection to your account.

1. Open your target window on the primary monitor. Add manual steps for sign-in, selecting the taxpayer, choosing a period and checking the result.
2. Press **Start teaching**. Hover over one named button or link, press **Ctrl + Alt + L** and leave the pointer there until the chime. Click it yourself to demonstrate the next step. Mark each action you want repeated. This is selective capture. Ordinary clicks and typing are not recorded.
3. Press **Ctrl + Alt + K** to review. Capture also ends after five minutes. If accessibility labels are missing or ambiguous, type an exact label or use a manual step. Remove the corresponding example placeholder. Review the order and add a final check.
4. Save. Routines are local JSON in `lui-routines.json`. Store generic instructions only. Keep credentials, OTPs, identifiers and private values out of names and labels.
5. Ask for the routine on Home or the floating bar, for example `मुझे जीएसटीआर ३बी डाउनलोड करके दो`. Combine saved routines with `then` or `phir`. Use **Ask Gemini to plan** for a less exact goal. With your approval the planner sends the goal and routine titles to Google's Gemini text API. The model can select saved routines and suggest manual steps. It cannot run actions itself.
6. Review the plan. Keep the correct site and window behind Lui. Click **Start** or complete a manual step and confirm. To choose a different window, click **Start from target window**, switch to it and press **Ctrl + Alt + R** within 45 seconds. Check each click before approving. Use Esc to interrupt. Inspect an uncertain result before continuing. A label alone cannot establish which website or account is open.

One routine holds up to 32 steps. A plan can combine six routines with up to 64 steps. Unreadable windows, duplicate controls, login challenges and changed interfaces can require manual intervention. A finished plan does not independently prove a file was downloaded. Check the actual PDF and period.

### Automatic replay on Windows

For an explicitly approved run, finish the plan with a visible label check. Select **Run automatically**, switch to the intended window and press **Ctrl + Alt + R** within 45 seconds. Supported native buttons are listed in [lesson-native.js](../app/lesson-native.js). A window change, an ambiguous target or user intervention can stop replay. Use reviewed Start for other steps.

## My day

![My day](../media/lui-today.png)

- Set a name and local time for a daily briefing. The first check after that time includes today's remaining reminders and open tasks. Clear the time to turn it off. The app must be running for alerts.
- The seven-day chart counts current tasks by their latest completion date. Reopening or deleting tasks changes these numbers. Notes created before the upgrade have no creation date.
- Show the animated always-on-top companion, drag it using its handle, click its portrait to reopen Lui, or use × to close it. Movement respects reduced-motion settings.
- Windows playback controls send system media keys to the active player. Volume buttons affect the computer's sound.
- Calendar opens a 30-minute event draft using your local date and time. Upcoming Planner entries also have a Calendar button. WhatsApp opens a message draft using a number with country code. Links contain the entered text and can appear in browser history. Review the draft and choose Save or Send yourself. There is no inbox access or automatic calendar sync.
- Conversation memory is optional. When on, up to 50 AI text exchanges are encrypted with Electron safeStorage in the app profile. Excerpts of up to four earlier exchanges can accompany later AI text prompts, including after switching providers. This does not save live audio or screen captures. Disable memory to stop retrieval, or clear it to remove stored exchanges.

## Offline voice and alarms

The Windows x64 build includes the multilingual Whisper model. Choose Hindi or English beside **Offline voice** on Home. Select Offline voice, speak, then pause or choose Finish. Escape cancels. Speech is processed locally using a temporary WAV file that Lui removes after processing. Interrupted shutdowns can leave a file in the system temp directory. Recognized Planner commands run locally. Other speech returns as a draft for review.

For hands-free use, enable wake listening in Voice and say **Hey Lui, set a reminder**. Wait until Listening appears and speak the full command. Wake listening pauses after that recording. Windows wake recognition needs English US speech support. Offline voice and live provider voice are separate modes.

| Example | Action |
| --- | --- |
| `remind me daily at 8 am to exercise` | Repeat each day |
| `रोज सुबह ७ बजे याद दिलाना योग` | Set a daily reminder in Hindi |
| `remind me weekly at 6 pm to review expenses` | Repeat every seven days from the next occurrence |
| `set an alarm for 7:30 am daily` | Ring using the Windows alert sound |
| `stop alarm` | Silence the alarm |
| `snooze reminder exercise` | Snooze a uniquely named reminder for ten minutes |
| `cancel reminder exercise` | Remove the uniquely named reminder, including its repeats |
| `morning briefing` | Open the My day report |

Alarms sound for up to 30 seconds. Windows notification and audio settings affect delivery. Closing the app stops its timers. This is not a system alarm that wakes a sleeping PC.

## Planner

Type these on Home or in the floating command bar. The examples are independent commands.

| Command | Result |
| --- | --- |
| `note karo buy milk and tea` | Save a note |
| `याद रखो मीटिंग रूम २` | Save a Hindi note |
| `todo finish homework` | Create a task you can complete or reopen |
| `remind me in 20 minutes to stretch` | Set a relative reminder |
| `मुझे १ घंटा बाद दवा याद दिलाना` | Set a reminder one hour from now |
| `kal subah 9 baje yaad dilana call home` | Set a reminder for tomorrow morning |
| `कल शाम ५ बजे मीटिंग याद दिलाना` | Set a reminder for tomorrow at 5 pm |
| `show my reminders` | Open Planner |

Use the date picker for other dates. Times follow the computer's local clock. Keep Lui running and allow desktop notifications. Overdue reminders appear on the next launch. Snooze a due reminder for ten minutes. Planner supports up to 500 items of 500 characters each. Search filters all entries.

![Offline voice and saved reminder confirmation](../media/lui-planner.png)

## Privacy and control

- New profiles default to reviewing sensitive actions. Existing explicit approval choices are preserved. Hands-free mode can send messages and upload files without a second prompt.
- Planner writes plain JSON to `lui-planner.json` in Electron's user data directory. Existing Jiwa profiles can continue to use their previous directory. Avoid storing secrets. Reminder text can appear on the lock screen.
- The local Planner parser does not need an AI provider. Live sessions can share screen images and microphone audio with the provider, including anything visible in Planner. Provider charges may apply. Muting the microphone does not end screen sharing.
- Optional analytics is off by default. See [analytics details](ANALYTICS.md).
- Existing update and publication settings still point to the upstream Jiwa repository. A future upstream update can replace custom changes. This local build has not been published.

## Desktop tasks

On Windows, try *“Notepad kholo aur Chrome kholo”*. Lui can restore an open window before moving to the next command. Type *“phir Notepad kholo”* during the task to queue a follow-up. **Stop** cancels remaining steps. For YouTube and Google, Lui can reuse a Chrome window whose selected tab matches the site.

On Windows and Mac, **Voice → Use Space shortcuts** is optional. Two quick taps can start or stop a live session. One tap mutes or unmutes the microphone while listening. The active app can still receive those spaces. Screen sharing continues while the mic is muted. A Mac with a supported notch can show voice status at the top of the display.

**Connections → Share desktop context with AI** is off by default. When enabled, supported AI requests can include open window titles and up to 12 recent Lui actions from the last 30 minutes. This history stays in memory until it expires, you turn the option off or you quit. Window titles may contain sensitive text. This setting is separate from sharing button names.

With Gemini Live, try *"Chrome kholo, Connect pe click karo, phir neeche scroll karo."* Name a window for follow-up commands such as *"Chrome ko left side mein laga do"*, *"Chrome minimize karo"* or *"Chrome band kar de"*. If several Chrome windows are open, Lui uses the active one, otherwise the one you used last. Closing a window respects its save prompts.

Say *"Desktop dikhao"* or *"Windows D dabao"* to show the desktop. Say *"Screenshot lo"* to save a PNG of the primary screen in **Pictures/Lui**. Say *"Screenshot desktop pe save kar do"* for the Desktop or *"Screenshot yahan save karo"* to choose a folder. **Connections → Choose file** selects an existing file. Lui remembers one file until you replace it, clear it or quit. **Clear** leaves the file on disk.

For an existing draft, try *"Screenshot lo, is Gmail draft mein attach karo aur send karo."* For a new message, give the full recipient address, subject and message. Sign in to Gmail in your browser first. Lui works through the visible browser interface. On Windows the attachment action supports the standard browser Open dialog. With a custom picker or on Mac, select the file yourself.

In hands-free mode Lui uploads and sends as soon as you ask, so name the recipient and message clearly. A site can receive the file immediately. A sign-in screen can require your help.

## Development and verification

Run these commands in the root folder with Node.js 22.13 or later.

```sh
npm ci
npm run setup:voice
npm start
npm test
npm run smoke
npx electron-builder --win zip --x64 --publish never
```

The root test command targets only the root test suite. The smoke test uses a temporary profile and synthetic Planner entries. The original setup wizard test is available as `npm run smoke:legacy` and expects the older first-run flow. Some optional benchmark, demo, design and language documentation fixtures are missing from this checkout. Those suites report skips until the original datasets are restored.

