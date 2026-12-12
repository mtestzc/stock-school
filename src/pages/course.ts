import type { Cleanup } from '../main';
import { LESSON_ORDER, LEVELS, findLesson, lessonNumber, nextLessonId } from '../content/course';
import type { Challenge, Lesson } from '../content/types';
import { gradeQuiz, isUnlocked, lessonProgress, PASS_MARK, recordChallenge, recordQuiz } from '../core/progress';
import { h } from '../ui/dom';
import { getState, toast, update } from '../ui/store';
import { checkTask } from '../ui/checks';
import { LABS } from '../labs';

export function coursePage(root: HTMLElement) {
  const s = getState();
  const total = LESSON_ORDER.length;
  const done = LESSON_ORDER.filter((id) => lessonProgress(s, id).passed).length;
  root.classList.add('narrow');
  root.append(
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Course'), h('p', null, 'Pass each quiz (80%+) to unlock the next lesson. Labs and challenges are always worth doing.'))),
    h('div', { class: 'progress', style: 'margin-bottom:18px' }, h('i', { style: `width:${(100 * done) / total}%` })),
    ...LEVELS.map((lv) =>
      h(
        'section',
        { class: 'card level-card', style: 'margin-bottom:16px' },
        h('span', { class: 'bar', style: `background:${lv.color}` }),
        h('div', { class: 'level-head' }, h('div', null, h('div', { class: 'level-num' }, `LEVEL ${lv.num}`), h('h2', { style: 'margin:0' }, lv.title)), h('span', { class: 'muted small' }, lv.tagline)),
        h(
          'div',
          { class: 'lesson-list' },
          ...lv.lessons.map((l) => {
            const p = lessonProgress(s, l.id);
            const unlocked = isUnlocked(s, LESSON_ORDER, l.id);
            return h(
              'a',
              { class: `lesson-row ${p.passed ? 'passed' : ''} ${unlocked ? '' : 'locked'}`, href: `#/lesson/${l.id}`, 'aria-disabled': unlocked ? null : 'true' },
              h('span', { class: 'status' }, p.passed ? '✓' : unlocked ? lessonNumber(l.id).split('.')[1] : '🔒'),
              h('div', null, h('div', { style: 'font-weight:600' }, `${lessonNumber(l.id)} ${l.title}`), h('div', { class: 'small muted' }, l.summary)),
              h(
                'span',
                { class: 'meta' },
                p.challengeDone ? h('span', { class: 'pill up', title: 'Challenge done' }, '★') : null,
                p.bestScore ? h('span', { class: `pill ${p.passed ? 'up' : 'warn'}` }, `${Math.round(p.bestScore * 100)}%`) : null,
                h('span', null, `${l.minutes} min`),
              ),
            );
          }),
        ),
      ),
    ),
  );
}

const STEPS = ['learn', 'lab', 'quiz', 'challenge'] as const;
type Step = (typeof STEPS)[number];

export function lessonPage(root: HTMLElement, params: string[]): Cleanup {
  const [id, stepParam] = params;
  const found = findLesson(id);
  root.classList.add('narrow');
  if (!found) {
    root.append(h('h1', null, 'Lesson not found'), h('a', { href: '#/course' }, 'Back to the course'));
    return;
  }
  const { level, lesson } = found;
  const s = getState();
  if (!isUnlocked(s, LESSON_ORDER, id)) {
    const prev = LESSON_ORDER[LESSON_ORDER.indexOf(id) - 1];
    root.append(
      h('h1', null, `🔒 ${lesson.title}`),
      h('p', null, 'This lesson unlocks when you pass the quiz of the previous lesson.'),
      h('a', { class: 'btn primary', href: `#/lesson/${prev}/quiz` }, `Go to ${lessonNumber(prev)} quiz`),
    );
    return;
  }
  const step: Step = (STEPS as readonly string[]).includes(stepParam) ? (stepParam as Step) : 'learn';
  const p = lessonProgress(s, id);
  const stepDone: Record<Step, boolean> = { learn: true, lab: p.labOpened, quiz: p.passed, challenge: p.challengeDone };
  const labels: Record<Step, string> = { learn: 'Learn', lab: 'Lab', quiz: 'Quiz', challenge: 'Challenge' };

  root.append(
    h('div', { class: 'crumbs' }, h('a', { href: '#/course' }, 'Course'), ` / Level ${level.num}: ${level.title}`),
    h('h1', null, `${lessonNumber(id)} ${lesson.title}`),
    h('p', { class: 'muted' }, lesson.summary),
    h(
      'div',
      { class: 'lesson-steps' },
      ...STEPS.map((st, i) =>
        h('a', { href: `#/lesson/${id}/${st}`, class: `${st === step ? 'active' : ''} ${stepDone[st] && st !== 'learn' ? 'done' : ''}` }, h('span', { class: 'dot' }, stepDone[st] && st !== 'learn' ? '✓' : String(i + 1)), labels[st]),
      ),
    ),
  );
  const body = h('div');
  root.appendChild(body);
  let cleanup: Cleanup = undefined;
  if (step === 'learn') renderLearn(body, lesson);
  else if (step === 'lab') cleanup = renderLab(body, lesson);
  else if (step === 'quiz') renderQuiz(body, lesson);
  else renderChallenge(body, lesson);
  return cleanup;
}

function renderLearn(el: HTMLElement, lesson: Lesson) {
  el.append(
    h('h3', { style: 'margin-top:0' }, 'New words in this lesson'),
    h('div', { class: 'terms' }, ...lesson.terms.map((t) => h('div', { class: 'term' }, h('b', null, t.term), t.def))),
    h('article', { class: 'lesson-body card', html: lesson.body }),
    lesson.sources?.length
      ? h('div', { class: 'sources', style: 'margin-top:14px' }, h('b', null, 'Sources'), h('ul', null, ...lesson.sources.map((src) => h('li', null, h('a', { href: src.url, target: '_blank', rel: 'noopener' }, src.label)))))
      : null,
    h('div', { class: 'row', style: 'margin-top:18px' }, h('a', { class: 'btn primary', href: `#/lesson/${lesson.id}/lab` }, 'Next: the lab →')),
  );
}

function renderLab(el: HTMLElement, lesson: Lesson): Cleanup {
  update((s) => {
    const p = lessonProgress(s, lesson.id);
    if (!p.labOpened) s.lessons[lesson.id] = { ...p, labOpened: true };
  });
  const host = h('div', { class: 'card' });
  el.append(h('h2', null, `🔬 ${lesson.lab.title}`), h('p', { class: 'muted' }, lesson.lab.intro), host);
  const lab = LABS[lesson.lab.id];
  const cleanup = lab ? lab(host) : host.append('Lab coming soon.');
  el.append(h('div', { class: 'row', style: 'margin-top:18px' }, h('a', { class: 'btn primary', href: `#/lesson/${lesson.id}/quiz` }, 'Next: the quiz →')));
  return cleanup;
}

function renderQuiz(el: HTMLElement, lesson: Lesson) {
  const answers: number[] = lesson.quiz.map(() => -1);
  const form = h('form', { class: 'card' });
  const result = h('div');
  const draw = (graded: boolean) => {
    form.replaceChildren(
      ...lesson.quiz.map((q, qi) =>
        h(
          'div',
          { class: 'q' },
          h('div', { class: 'q-title' }, `${qi + 1}. ${q.q}`),
          ...q.choices.map((c, ci) => {
            const cls = graded ? (ci === q.answer ? 'correct' : ci === answers[qi] ? 'wrong' : '') : '';
            return h(
              'label',
              { class: `choice ${cls}` },
              h('input', {
                type: 'radio',
                name: `q${qi}`,
                checked: answers[qi] === ci,
                disabled: graded,
                onchange: () => (answers[qi] = ci),
              }),
              h('span', null, c),
            );
          }),
          graded ? h('div', { class: 'explain' }, `${answers[qi] === q.answer ? '✅' : '❌'} ${q.explain}`) : null,
        ),
      ),
      graded
        ? h('button', { class: 'btn', type: 'button', onclick: () => { answers.fill(-1); result.replaceChildren(); draw(false); } }, 'Try again')
        : h('button', { class: 'btn primary', type: 'submit' }, 'Submit answers'),
    );
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (answers.includes(-1)) {
      toast('Answer every question first.', 'error');
      return;
    }
    const g = gradeQuiz(lesson.quiz.map((q) => q.answer), answers);
    let firstPass = false;
    update((s) => {
      firstPass = recordQuiz(s, lesson.id, g.score, g.passed).firstPass;
    });
    const next = nextLessonId(lesson.id);
    result.replaceChildren(
      h(
        'div',
        { class: `score-banner ${g.passed ? 'pass' : 'fail'}` },
        h('span', { class: 'big' }, `${g.right}/${g.total}`),
        h(
          'div',
          null,
          h('b', null, g.passed ? (firstPass ? 'Passed! +100 XP' : 'Passed!') : `Not yet. You need ${Math.ceil(PASS_MARK * g.total)}/${g.total}.`),
          h('div', { class: 'small muted' }, g.passed ? (next ? `${lessonNumber(next)} is unlocked.` : 'You finished the final lesson!') : 'Read the explanations below, then try again. Unlimited attempts.'),
        ),
        h('span', { class: 'spacer', style: 'flex:1' }),
        g.passed ? h('a', { class: 'btn primary', href: `#/lesson/${lesson.id}/challenge` }, 'Challenge →') : null,
      ),
    );
    draw(true);
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  draw(false);
  el.append(h('p', { class: 'muted' }, `${lesson.quiz.length} questions. Pass mark ${PASS_MARK * 100}%. You will see an explanation for every answer.`), result, form);
}

function renderChallenge(el: HTMLElement, lesson: Lesson) {
  const c: Challenge = lesson.challenge;
  const s = getState();
  const done = lessonProgress(s, lesson.id).challengeDone;
  const feedback = h('div');
  const hint = h('div', { class: 'callout hidden' }, h('b', null, 'Hint: '), c.hint);
  const solution = h('div', { class: 'callout good hidden' }, h('b', null, 'Solution: '), c.solution);
  const succeed = () => {
    let first = false;
    update((st) => {
      first = recordChallenge(st, lesson.id);
    });
    feedback.replaceChildren(h('div', { class: 'callout good' }, h('b', null, first ? 'Challenge complete! +50 XP ' : 'Correct! '), c.solution));
  };
  const card = h('div', { class: 'card stack' }, h('div', { class: 'pill warn' }, '🏁 Challenge'), h('p', { style: 'font-size:1.05rem' }, c.prompt));
  if (c.kind === 'numeric') {
    const input = h('input', { type: 'text', inputmode: 'decimal', placeholder: c.unit ? `Answer (${c.unit})` : 'Answer', style: 'max-width:240px' });
    card.append(
      h(
        'form',
        {
          class: 'row',
          onsubmit: (e: Event) => {
            e.preventDefault();
            const v = parseFloat(input.value.replace(/[$,%\s]/g, ''));
            if (Number.isNaN(v)) return toast('Enter a number.', 'error');
            if (Math.abs(v - c.answer) <= c.tolerance + 1e-9) succeed();
            else feedback.replaceChildren(h('div', { class: 'callout bad' }, 'Not quite. Check your steps, or open the hint.'));
          },
        },
        input,
        h('button', { class: 'btn primary' }, 'Check'),
      ),
    );
  } else if (c.kind === 'choice') {
    card.append(
      ...c.choices.map((ch, i) =>
        h(
          'button',
          {
            class: 'choice',
            style: 'width:100%;text-align:left',
            onclick: () => (i === c.answer ? succeed() : feedback.replaceChildren(h('div', { class: 'callout bad' }, 'Not quite. Think it through again, or open the hint.'))),
          },
          ch,
        ),
      ),
    );
  } else {
    const status = checkTask(s, c.check);
    card.append(
      h('div', { class: `callout ${status.done ? 'good' : ''}` }, h('b', null, 'Status: '), status.detail),
      h(
        'div',
        { class: 'row' },
        h('a', { class: 'btn primary', href: c.link }, `${c.linkLabel} →`),
        h(
          'button',
          {
            class: 'btn',
            onclick: () => {
              const st = checkTask(getState(), c.check);
              if (st.done) succeed();
              else feedback.replaceChildren(h('div', { class: 'callout bad' }, `Not done yet: ${st.detail}`));
            },
          },
          'Check my progress',
        ),
      ),
    );
    if (status.done && !done) succeed();
  }
  card.append(
    h('div', { class: 'row' }, h('button', { class: 'btn ghost sm', onclick: () => hint.classList.toggle('hidden') }, 'Show hint'), h('button', { class: 'btn ghost sm', onclick: () => solution.classList.toggle('hidden') }, 'Show solution')),
    hint,
    solution,
    feedback,
  );
  const next = nextLessonId(lesson.id);
  el.append(
    done ? h('div', { class: 'callout good' }, '★ You already completed this challenge.') : null,
    card,
    h(
      'div',
      { class: 'row', style: 'margin-top:18px' },
      next && lessonProgress(getState(), lesson.id).passed ? h('a', { class: 'btn primary', href: `#/lesson/${next}` }, `Next lesson: ${lessonNumber(next)} →`) : null,
      !lessonProgress(getState(), lesson.id).passed ? h('a', { class: 'btn', href: `#/lesson/${lesson.id}/quiz` }, 'Pass the quiz to unlock the next lesson') : null,
      h('a', { class: 'btn ghost', href: '#/course' }, 'Course map'),
    ),
  );
}
