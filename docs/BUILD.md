# Engineering notes

## Scope of this submission

The starting point was the open-source Jiwa desktop application. Its Electron shell, model integrations, control guards and parts of the speech and packaging infrastructure are inherited. Existing internal filenames and compatibility settings retain the earlier project names.

Codex helped adapt this project into Lui, implement and debug routine memory, Windows replay, Hindi command parsing, the planner, Telegram integration and the interface. It also helped build the test fixtures, diagnose focus and timing failures, package Windows builds and prepare these docs. The portrait was generated for Lui.

## How a task moves through the app

```mermaid
flowchart LR
  A[Text or local speech] --> B{Known task?}
  B -->|Reminder| C[Local planner]
  B -->|Routine| D[Saved steps]
  B -->|Unknown| E[Teach or request a plan]
  E --> D
  D --> F[Review and start]
  F --> G[Find named control]
  G --> H{Unique match?}
  H -->|Yes| I[Act and check result]
  H -->|No| J[Pause for the user]
```

- [Routine library](../app/lessons.js) normalizes aliases, checks labels and persists the steps.
- [Lesson agent](../app/lesson-agent.js) handles teaching shortcuts, optional planning, interruption and manual checkpoints.
- [Windows replay](../app/lesson-native.js) limits automatic activation to named buttons in a single window. The [Windows adapter](../app/controls/windows.js) checks the target before invoking it.
- [Telegram](../app/telegram.js) pairs a private chat with a short-lived code. Use a dedicated bot with no other poller. A webhook is left unchanged. The OS key store protects bot settings.
- [Planner](../app/planner.js) parses local commands and stores task and reminder data.

## Verification and boundaries

A Windows test captured a sample button, saved a two-button routine with a result check and loaded it after restarting. The final run reached **Report ready**. An earlier attempt stopped on the wrong window. This is a controlled demo. GSTR-3B is an example checklist only.

Generated Hindi audio was recognized locally. Accuracy with a person speaking into a physical microphone still needs wider testing. Telegram tests simulate the API. Optional fixture suites can skip when their external datasets are missing. Keep Lui running and the computer awake for alarms.

The Windows bundle includes the offline model. Cloud services need separate keys. Build with Node 24 and the checked-in lockfile. The packaging checks compare shipped application files and the Whisper model against their expected contents. Local builds are unsigned.
