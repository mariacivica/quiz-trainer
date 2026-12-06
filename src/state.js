// Estado compartido de la aplicación en ejecución.
// Un único objeto mutable: los módulos leen y escriben state.x en lugar de usar variables globales.
export const state = {
  subjects: [],          // banco activo (ejemplo o importado)
  isCustomBank: false,
  progress: {},          // { [idPregunta]: estado } — ver core/progress.js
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
  session: null,         // test en curso
  timerInterval: null,
  bankHideAnswers: false
};
