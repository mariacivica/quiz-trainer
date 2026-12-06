# Iterum · Exam & Certification Prep

[![CI](https://github.com/mariacivica/quiz-trainer/actions/workflows/ci.yml/badge.svg)](https://github.com/mariacivica/quiz-trainer/actions/workflows/ci.yml)

**[Try the live demo →](https://mariacivica.github.io/quiz-trainer/)** · [Leer en español](README.es.md)

A web app to prepare exams and certifications with multiple-choice tests: university courses, public exams or professional certifications (cloud, data, project management…). Try it without an account; sign in with Google to use your own questions and keep your progress on every device. No backend of its own and no runtime dependencies.

I built it to prepare the mid-term exams of my master's degree: I needed something better than a PDF of questions, with timed mock exams and a system that kept bringing back the questions I got wrong. This repository only ships a **sample bank with original content**; anyone can load their own bank as JSON, saved in their own Google Drive.

![Iterum home screen](docs/screenshot-en.png)

Answer on your laptop and carry on from your phone (the animation is in Spanish):

![Animation: a question answered on the laptop is saved to Google Drive and shows up on the phone](docs/demo.gif)

## Features

- **Three practice modes**:
  - **Study**: instant feedback with the explanation.
  - **Exam**: configurable penalty per wrong answer and time limit.
  - **Mock exam**: 40 mixed questions in 90 minutes.
- **Spaced repetition**: each question comes back after 0, 1, 3, 7 or 14 days depending on your streak of correct answers. Failed questions come first.
- **Filters** by unit, question type and status (new, failed, not mastered, flagged as doubt).
- **Statistics** by subject, unit and type, with a list of your weakest questions.
- **Browsable bank**: search, hideable answers and error reports on questions that can be copied and shared.
- **Importable banks**: the format is validated and errors are explained clearly.
- **Spanish and English**: Spanish by default, with an ES / EN switch in the header. The choice is remembered, and the sample bank is available in both languages with shared progress.
- **Try it without an account, save with Google**: anyone can practise with the sample questions straight away. Signing in with Google saves your progress and your own questions in your Google Drive and keeps them in step between your computer and your phone. See [Accounts and sync](#accounts-and-sync-with-google-drive).
- **Visible storage errors**: if the browser cannot save (full storage or private browsing), the app says so instead of silently losing progress.
- **Made for non-technical people**: a getting started guide on the home screen, a **Help** dialog with frequent questions, and a **My data** menu where every option explains what it does.
- **No `alert`/`confirm`/`prompt`**: custom toasts and native `<dialog>` modals, accessible and styled like the app.
- **Accessible**: fully usable with keyboard and screen reader (`aria-pressed` toggles, `aria-live` announcements, focus management, skip link), WCAG AA (Web Content Accessibility Guidelines) contrast in light and dark themes, and `prefers-reduced-motion` support. Audited with axe-core: 0 issues on every view.
- **Comfortable**: keyboard shortcuts, dark mode and mobile layout.

## Use your own questions (no coding needed)

1. **Open the app**: [live demo](https://mariacivica.github.io/quiz-trainer/). Nothing to install. Press **Sign in with Google**: your own questions need an account so they are saved in your Drive.
2. **Download the template**: in the app, open **My data** → **Download the question template** (or open [`examples/bank-template.json`](examples/bank-template.json) here and click **Download raw file**).
3. **Fill it in** with your subjects and questions, in one of two ways:
   - Edit the file with any text editor (Notepad, VS Code…) following the [format below](#question-bank-format).
   - Or let an AI assistant write it for you from your notes or a list of questions: see [the prompt below](#create-your-bank-with-an-ai-assistant).
4. **Import it**: in the app, open **My data** → **Use my own questions** and choose your `.json` file. If something is wrong, the app tells you exactly where, for example: _"Biology, question 12: "correct" must be the position (starting at 0) of the correct answer."_ Fix it and import it again.
5. To go back to the sample questions, open **My data** → **Back to the sample questions**.

**Where is my data?** Your bank and your progress stay **in your browser**: nothing is uploaded anywhere.

- Your questions and progress are saved in your Google Drive, so clearing the browser data or changing device loses nothing: sign in again and they come back.
- If you update your bank later, **keep the same `id` for each question** so its progress is kept.

### Create your bank with an AI assistant

Paste this prompt into an AI assistant, followed by your questions or notes, and save the answer as a `.json` file:

```text
Convert the questions below into a JSON array with this exact format, and reply only with the JSON:
[
  {
    "id": "short_subject_id",
    "name": "Subject name",
    "questions": [
      {
        "id": "short_subject_id_1",
        "unit": "Unit 1",
        "category": "Theory",
        "stem": "Question text",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correct": 1,
        "explanation": "Why the correct answer is right"
      }
    ]
  }
]
Rules: "correct" is the position of the right answer starting at 0 (A = 0, B = 1…);
2 to 6 options per question; ids must be unique and use only letters, numbers, "_", "." or "-".
If my material does not say which answer is correct, ask me instead of guessing.

QUESTIONS:
(paste your questions or notes here)
```

Always review the result before studying with it: an AI can make mistakes, especially with the correct answers.

## Accounts and sync with Google Drive

- **Without an account** you can practise with the sample questions; answers are not saved.
- **Sign in with Google** to use your own questions and keep your progress. Everything is saved in a **hidden app folder in your own Google Drive** (`appDataFolder`): only this app can see it, it does not appear among your files, and there is no other server. The account e-mail is shown in **My data** so you know who is signed in.
- **On another device**, sign in with the same account and your questions and progress appear.
- Each answer syncs a few seconds later. Without a connection the app keeps working and syncs on the next click. The Google session lasts about an hour; after that, one click on the sync button continues.
- Merging is done per question: the highest correct/wrong counts and the most recent result win. A progress reset or a newly imported bank on one device reaches the others too.
- **Sign out** removes the data from that device; it stays in your Drive. See the [privacy policy](https://mariacivica.github.io/quiz-trainer/privacy.html).

Google sign-in needs a real web address, so when the built HTML file is opened with a double click the app falls back to saving only in that browser.

**In a fork**, set your own `GOOGLE_CLIENT_ID` in `src/config.js` (without it, the app saves only in the browser): create a project in Google Cloud, enable the Google Drive API, configure the OAuth consent screen and create an OAuth client of type _Web application_ with your site as an authorised JavaScript origin. The app only asks for `drive.appdata` and `userinfo.email`, which Google classifies as non-sensitive, so it can be published without an app review.

## Development

```bash
npm install
npm run dev      # dev server with hot reload
npm run build    # outputs dist/index.html
```

`npm run build` produces **a single `dist/index.html`** with everything inlined (thanks to `vite-plugin-singlefile`). It works by double-clicking it, with no server and no connection, and it is the same file the CI deploys to GitHub Pages.

To use your own questions, see [Use your own questions](#use-your-own-questions-no-coding-needed).

## Tests

The logic without UI (bank validation, spaced repetition, progress merging and scoring) lives in `src/core/` and is unit tested with [Vitest](https://vitest.dev/). There are also tests for the DOM helper, storage (simulating full or blocked storage), dialogs and translations (both languages must have the same keys and placeholders). They run on every push with GitHub Actions.

```bash
npm test            # run the tests
npm run coverage    # tests with a coverage report
```

## Code quality

- **ESLint** catches bugs and bad practices. Custom rules forbid `innerHTML` (except in `src/dom.js`), `alert`/`confirm`/`prompt` and direct `localStorage` access outside `src/storage.js`.
- **Stylelint** catches CSS errors, duplicated selectors and properties, and enforces modern notation.
- **Prettier** keeps JS, CSS, HTML, Markdown and JSON consistently formatted.
- **Husky + lint-staged** check and format staged files before every commit.
- **CI/CD**: every push runs lint, tests with coverage and the build; if everything passes on `main`, the demo is deployed to GitHub Pages automatically.

```bash
npm run lint        # ESLint + Stylelint + format check
npm run format      # format everything with Prettier
```

## Question bank format

There is a template in [`examples/bank-template.json`](examples/bank-template.json).

```json
[
  {
    "id": "my_subject",
    "name": "My subject",
    "questions": [
      {
        "id": "my_1",
        "unit": "Unit 1",
        "category": "Theory",
        "stem": "Question text",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correct": 1,
        "explanation": "Why B is correct."
      }
    ]
  }
]
```

| Field                        | Required | Notes                                                                                          |
| ---------------------------- | -------- | ---------------------------------------------------------------------------------------------- |
| `name`, `questions`          | Yes      | One entry per subject                                                                          |
| `stem`, `options`, `correct` | Yes      | 2 to 6 options. `correct` is the position of the right answer, starting at 0                   |
| `id`                         | No       | Generated if missing. Letters, numbers, `_`, `.` and `-` only. Keep it stable to keep progress |
| `unit`, `category`           | No       | Defaults to `General`. Units are detected automatically                                        |
| `explanation`, `reference`   | No       | Shown when an answer is marked                                                                 |

> `.gitignore` excludes `*.json` files so a personal bank or a progress backup is never committed by mistake.

## Tech and decisions

- **HTML, CSS and JavaScript without frameworks**, organised in ES modules and bundled with **Vite** into a single HTML file that works offline.
- **State in `localStorage`** with versioned keys (`repasa_progress_v1`, `repasa_bank_v1`, `repasa_lang_v1`).
- **Local-first sync**: the app always works from `localStorage` and Google Drive is the copy that travels between devices. The merge is pure, tested logic (`src/core/sync.js`); the Drive client uses plain `fetch` (`src/drive.js`) and the access token lives only in memory.
- **Small i18n layer** (`src/i18n/`): static markup uses `data-i18n` attributes and dynamic views call `t()`. Switching language re-renders the current view in place, even in the middle of a test.
- **Documented design system** in [`DESIGN.md`](DESIGN.md): colour tokens with their roles, typography, spacing and components for light and dark themes.
- **Layered CSS** (`src/styles/`): each selector is defined once and there are no inline styles except data-driven widths (progress bars). Visibility is handled with the `hidden` attribute.
- **Security**: imported content is never inserted as HTML. Views build the DOM with a small helper (`h()` in `src/dom.js`) that adds text as text nodes, and ids are validated on import.
- **Event delegation**: no `onclick` in the HTML. Each element declares its action with `data-action` and a single listener handles it (`src/actions.js`).

```
├── index.html               markup and views
├── src/
│   ├── main.js              entry point: initial state, language and boot
│   ├── core/                pure, testable logic (no DOM)
│   │   ├── bank.js          bank validation and units
│   │   ├── progress.js      per-question stats and progress merging
│   │   ├── scheduler.js     spaced repetition
│   │   ├── scoring.js       mark with penalty
│   │   ├── sync.js          merging the data of two devices
│   │   └── utils.js         shuffle, time format, HTML escaping
│   ├── i18n/                translations (es.js, en.js) and t()
│   ├── views/               one module per screen (home, setup, quiz, results, bank, stats, nav), the data menu and the help
│   ├── state.js             shared runtime state
│   ├── progress-store.js    progress in localStorage
│   ├── io.js                bank import, back to the sample bank and progress reset
│   ├── auth-state.js        session state: signed out, signed in or local only
│   ├── sync.js              Google Drive sync (button, automatic sync)
│   ├── drive.js             minimal Drive client for the hidden app folder
│   ├── google-auth.js       Google sign-in (Google Identity Services)
│   ├── actions.js           event delegation (data-action)
│   ├── dom.js               h() helper to build DOM safely
│   ├── feedback.js          toasts and dialogs
│   ├── storage.js           localStorage access that never throws
│   ├── keyboard.js          keyboard shortcuts
│   ├── config.js            constants
│   ├── data/demo-bank.js    sample bank (Spanish and English)
│   └── styles/              layered CSS: tokens, base, layout, components, views, utilities
├── tests/                   unit tests (Vitest)
├── examples/                bank template
├── public/privacy.html      privacy policy linked from the Google consent screen
└── DESIGN.md                design system
```

## Roadmap

- [x] Unit tests for the core logic and CI with GitHub Actions.
- [x] Split the app into ES modules bundled with Vite.
- [x] Replace inline `onclick` handlers with event delegation and `innerHTML` with DOM nodes.
- [x] Custom toasts and dialogs instead of `alert`/`confirm`, and visible storage errors.
- [x] Deduplicated, layered CSS without inline styles.
- [x] ESLint, Stylelint, Prettier, pre-commit hook and lint in CI.
- [x] Automatic deployment of the demo to GitHub Pages.
- [x] Spanish / English interface.
- [x] Getting started guide, help and download of the question template from the app.
- [ ] Import questions from a spreadsheet (CSV, comma-separated values).
- [ ] Installable PWA (Progressive Web App) that works offline.
- [x] Optional sync between devices with Google Drive.
- [ ] Own backend (Spring Boot) for sync with user accounts.

## License

MIT © María González Bejarano
