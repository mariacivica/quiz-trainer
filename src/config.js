// App constants
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const STORAGE_KEY = 'repasa_progress_v1';
export const THEME_KEY = 'repasa_theme_v1';
export const LANG_KEY = 'repasa_lang_v1';
export const BANK_KEY = 'repasa_bank_v1';
export const META_KEY = 'repasa_meta_v1'; // { resetAt, bankUpdatedAt }: needed to merge devices
export const SYNC_KEY = 'repasa_sync_v1'; // { connected, email, lastSyncAt }: the Google session
export const START_KEY = 'repasa_start_v1'; // 'dismissed' once the getting started guide is hidden

// Where the step-by-step guide to create a question bank lives (README in each language)
export const GUIDE_URLS = {
  es: 'https://github.com/mariacivica/quiz-trainer/blob/main/README.es.md#usar-tus-propias-preguntas-sin-programar',
  en: 'https://github.com/mariacivica/quiz-trainer#use-your-own-questions-no-coding-needed'
};

// Google Drive sync. The client ID is public by design (it identifies the app, it is not a secret).
// Leave it empty to hide the feature, e.g. in a fork without its own Google Cloud project.
export const GOOGLE_CLIENT_ID = '108251634172-dks60qhdjmkvptl4ma53bkpt12e8cs3e.apps.googleusercontent.com';
// Only the app's hidden Drive folder and the e-mail address (to show who is signed in): both non-sensitive
export const GOOGLE_SCOPES =
  'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email';
export const DRIVE_FILE_NAME = 'quiz-trainer-sync.json';

export const SUBJECT_STYLES = [
  {
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
    accent: '#FF6B57',
    soft: 'rgba(255,107,87,0.16)'
  },
  {
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    accent: '#2E9CEB',
    soft: 'rgba(46,156,235,0.16)'
  },
  {
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-6 9 6"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
    accent: '#F0A21A',
    soft: 'rgba(240,162,26,0.18)'
  },
  {
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M15.5 14.2c3.3-.4 6 1.6 6 4.8"/></svg>',
    accent: '#E2457A',
    soft: 'rgba(226,69,122,0.16)'
  }
];

// Mock exam format: 40 questions in 90 minutes
export const SIM_QUESTIONS = 40;
export const SIM_SECONDS = 90 * 60;
export const SECONDS_PER_Q = SIM_SECONDS / SIM_QUESTIONS; // 135 s = 2 min 15 s
