# Teach Lui to open a practice report

This demo uses a local Windows form. No real account, credentials, or tax documents are involved.

1. Run `npm start`. In a second PowerShell window in the same folder, run `npm run demo:windows`. Keep the practice form on the primary monitor.
2. In **Teach Lui**, name the routine **Practice report** and select **Start teaching**. Switch to the practice form.
3. Hover over **Open reports**. Press **Ctrl + Alt + L** and wait for the chime before clicking the button yourself. Do the same for **View details**.
4. When **Report ready** appears, press **Ctrl + Alt + K**. Add a **Check for** step with the exact label **Report ready**. Verify the two clicks followed by the check, then **Save routine**.
5. Click **Report ready** in the practice form to reset it. Restart Lui if you want to test persistence. Type **Practice report** on Home.
6. Review the sequence. Select **Run automatically**, confirm, switch to the form and press **Ctrl + Alt + R** within 45 seconds. Leave the mouse and keyboard still. Look for **Report ready** and the completed check in Lui.

If a label cannot be captured, enter it with **Click** and **Add step**. If focus changes, inspect the form before retrying. Close the form with its window close button.

## Short presentation

“I wanted a Hindi-speaking assistant that could learn a recurring task without a custom integration. Here I show Lui the buttons once. Then I restart the assistant and ask for the routine by name. It finds the controls again and checks the final result. For a task it cannot safely automate, I can add a manual checkpoint.”
