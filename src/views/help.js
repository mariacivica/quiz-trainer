// Help for people who are not technical: the getting started guide on the home screen,
// a help dialog with frequent questions, and a downloadable question template.
import template from '../../examples/bank-template.json';
import { GUIDE_URLS, START_KEY } from '../config.js';
import { $, h } from '../dom.js';
import { closeDialog, showContentDialog } from '../feedback.js';
import { getLanguage, t } from '../i18n/index.js';
import { readString, removeValue, writeValue } from '../storage.js';
import { goHome } from './nav.js';

export const isStartDismissed = () => readString(START_KEY) === 'dismissed';

/** Shows or hides the getting started guide on the home screen. */
export function renderGettingStarted() {
  $('gettingStarted').hidden = isStartDismissed();
}

export function dismissGettingStarted() {
  writeValue(START_KEY, 'dismissed');
  renderGettingStarted();
}

export function showGettingStartedAgain() {
  removeValue(START_KEY);
  closeDialog();
  goHome();
  renderGettingStarted();
  $('gettingStarted').scrollIntoView?.({ block: 'start' });
}

export function downloadTemplate() {
  const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: 'question-bank-template.json' });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const faq = (id, question, ...answer) =>
  h('section', { class: 'help-item', id }, h('h3', {}, question), ...answer.map(text => h('p', {}, text)));

function helpBody() {
  const guideLink = h(
    'a',
    { href: GUIDE_URLS[getLanguage()] || GUIDE_URLS.es, target: '_blank', rel: 'noopener' },
    t('help.questions.guide')
  );
  return h(
    'div',
    { class: 'help-body' },
    faq('help-saved', t('help.saved.q'), t('help.saved.a1'), t('help.saved.a2')),
    h(
      'section',
      { class: 'help-item', id: 'help-questions' },
      h('h3', {}, t('help.questions.q')),
      h('p', {}, t('help.questions.a1')),
      h('p', {}, t('help.questions.a2')),
      h(
        'div',
        { class: 'start-actions' },
        h(
          'button',
          { type: 'button', class: 'btn btn-secondary btn-sm', dataset: { action: 'download-template' } },
          t('menu.template')
        ),
        guideLink
      )
    ),
    faq('help-devices', t('help.devices.q'), t('help.devices.a1'), t('help.devices.a2')),
    faq('help-review', t('help.review.q'), t('help.review.a1'), t('help.review.a2')),
    h(
      'div',
      { class: 'start-actions' },
      h(
        'button',
        { type: 'button', class: 'btn btn-secondary btn-sm', dataset: { action: 'show-start' } },
        t('help.showStart')
      ),
      h('a', { href: './privacy.html', target: '_blank', rel: 'noopener' }, t('help.privacy'))
    )
  );
}

/** Opens the help. `section` scrolls to one question (e.g. "questions"). */
export function openHelp(section) {
  const body = helpBody();
  const dialog = showContentDialog({ title: t('help.title'), body });
  if (section) body.querySelector(`#help-${section}`)?.scrollIntoView?.({ block: 'start' });
  return dialog;
}
