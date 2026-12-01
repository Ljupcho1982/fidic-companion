# FIDIC Companion

An unofficial, offline desktop guide to the FIDIC contract suite (https://fidic.org/), built with Electron.

## Features
- **Projects**: scope, Employer, Contractor, Engineer and Engineer's Representative, funding, budget and programme, with the project's contracts, reports and deadlines together. Export and import a JSON backup.
- **Contracts**: the Contract Data / Appendix to Tender: form and edition, governing law and language, parties, Accepted Contract Amount, Performance Security, advance payment, retention and its limit, delay damages and their maximum, Letter of Acceptance, Contract Agreement, Notice of Commencement, Commencement, programme, Time for Completion, Defects Notification Period, DAAB/DAB, arbitration and insurances. Key dates go to the deadline tracker. Attach the contract documents.
- **FIDIC check for each contract**: flags missing Contract Data and late steps against the default periods. Covers the Contract Agreement within 35 days of the Letter of Acceptance (28 in 1999) under 1.6, the Performance Security within 28 days (4.2), Commencement within 42 days and 14 days' notice (8.1), the programme within 28 days (8.3), the DAAB within 28 days (21.1), insurances, and a retention limit.
- **Reports**: the Contractor's monthly progress report (Sub-Clause 4.20 in 2017, 4.21 in 1999) or the Engineer's supervision report. Fields follow items (a) to (h): works, photos, Plant, Personnel and Equipment, quality, Variations and Notices, health, safety and environment, and planned against actual progress with recovery measures. Each report is checked for the eight items, issue within 7 days of the period end, and gaps or overlaps with the previous report. Attach photos and documents, and print or save as PDF.
- **Native menu and shortcuts**: Ctrl+N new project, Ctrl+1 to Ctrl+9 to change section, Ctrl+Alt+S to hide or show the sidebar, plus backup and calendar export. The app follows the Windows light or dark setting.
- **Contract books**: Red, Yellow, Silver, Green, Gold, Emerald, Pink, Blue-Green and White, with who designs each, how the price works and who administers it.
- **Which book?**: tick the statements that fit your project to get a suggested form.
- **Clause explorer**: searchable plain-language notes on the 21 clauses of the 2017 General Conditions.
- **Time-bar calculator**: the full claim and dispute deadline chain for the 2017 and 1999 editions. Enter the dates steps actually happened and the later deadlines move to match.
- **Deadline tracker**: linked to projects, stored locally, with overdue and due-soon alerts and export to calendar (.ics).
- **Other time limits** and a **Glossary**.

## Download and install (Windows)
The easiest way. No Git or Node.js needed.

1. Open the [latest release](https://github.com/Ljupcho1982/fidic-companion/releases/latest).
2. Under **Assets**, download `FIDIC-Companion-Setup-1.0.0.exe`.
3. Run it and follow the installer. The installer is not code-signed, so Windows SmartScreen may show "Windows protected your PC". Click **More info**, then **Run anyway**.
4. Start **FIDIC Companion** from the Start menu or the desktop shortcut.

The app installs for your user only, in `%LOCALAPPDATA%\Programs\FIDIC Companion`. To remove it, go to **Settings > Apps > Installed apps**, find **FIDIC Companion** and choose **Uninstall**.

## Run from source
Use this to run the latest code or to change the app.

**You need:**
- [Git](https://git-scm.com/downloads), or use the ZIP download below.
- [Node.js](https://nodejs.org/) 18 or later (the LTS version is fine). npm comes with it.

**1. Get the code.** Clone the repository:
```
git clone https://github.com/Ljupcho1982/fidic-companion.git
cd fidic-companion
```
Without Git: on the repository page click **Code > Download ZIP**, extract it, and open a terminal in the extracted `fidic-companion-main` folder.

**2. Install the dependencies.** This downloads Electron, about 100 MB:
```
npm install
```

**3. Start the app:**
```
npm start
```

To get the latest changes later, run `git pull` and then `npm install` again.

## Build your own installer
```
npm run dist
```
The installer is written to `dist/FIDIC Companion Setup <version>.exe`. Run it as in [Download and install](#download-and-install-windows).

## Notes
- Data is stored on this computer only. Attached files are copied into the app's data folder (`%APPDATA%/fidic-companion/attachments`); deleting a record deletes its copies, never your originals. Backups exported from Projects do not include attached files.
- Summaries are original paraphrases, not FIDIC text. This is not legal advice. Particular Conditions and Contract Data can change any period shown.
- Security: context isolation is on, Node integration is off, the renderer is sandboxed and a strict CSP applies. External links open only for https://fidic.org.
