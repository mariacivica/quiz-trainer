// Shared runtime state of the app.
// A single mutable object: modules read and write state.x instead of using global variables.
export const state = {
  subjects: [], // active bank (sample or imported)
  isCustomBank: false,
  progress: {}, // { [questionId]: stat } — see core/progress.js
  currentSubjectId: null,
  cfg: {
    units: new Set(),
    categories: new Set(),
    filter: 'all',
    mode: 'study',
    penalty: 0,
    time: 0,
    count: 20
  },
  session: null, // test in progress
  timerInterval: null,
  bankHideAnswers: false,
  lastResult: null, // last marked test, used to re-render the results view
  reviewFilter: 'all'
};
