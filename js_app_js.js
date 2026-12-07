import { createLocalDatabase } from './db.js';
import { MODULES } from './data/modules.js';
import { ALL_LESSONS, LESSONS_BY_ID } from './data/lessons/index.js';

const db = createLocalDatabase();

const state = {
  currentLessonId: ALL_LESSONS[0]?.id ?? 'M00-L01',
  completedLessons: new Set(),
  revealedCards: new Set(),
  quizAnswers: {}
};

async function loadSavedState() {
  const progressList = await db.progress.getAll();
  progressList.forEach((item) => {
    if (item.completed) {
      state.completedLessons.add(item.lessonId);
    }
  });
}

function speakText(text) {
  if (!('speechSynthesis' in window)) {
    alert('La synthèse vocale n’est pas prise en charge par ce navigateur.');
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'fr-FR';
  window.speechSynthesis.speak(utterance);
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function renderSidebar() {
  return `
    <aside class="syllabus">
      <h1>BAC F3 Niger v5</h1>
      <p style="font-size:0.85rem;color:#cbd5e1;">
        Progression : ${state.completedLessons.size} / ${ALL_LESSONS.length} leçons disponibles
      </p>
      ${MODULES.map((mod) => {
        const availableLessons = mod.lessonIds
          .map((id) => LESSONS_BY_ID[id])
          .filter(Boolean);

        return `
          <div class="module-group">
            <div class="module-title">${escapeHtml(mod.code)} — ${escapeHtml(mod.title)}</div>
            ${
              availableLessons.length === 0
                ? `<div style="font-size:0.8rem;color:#94a3b8;padding:0.25rem 0.6rem;">(${mod.lessonIds.length} leçons à importer)</div>`
                : availableLessons
                    .map((lesson) => {
                      const isActive = lesson.id === state.currentLessonId;
                      const isDone = state.completedLessons.has(lesson.id);
                      return `
                        <button
                          class="lesson-btn ${isActive ? 'active' : ''}"
                          data-select-lesson="${escapeHtml(lesson.id)}"
                        >
                          <span>${escapeHtml(lesson.id)} : ${escapeHtml(lesson.title)}</span>
                          <span>${isDone ? '✓' : ''}</span>
                        </button>
                      `;
                    })
                    .join('')
            }
          </div>
        `;
      }).join('')}
    </aside>
  `;
}

function renderTools() {
  return `
    <div class="tts-tools">
      <button class="btn" id="btn-tts-read">🔊 Écouter la leçon</button>
      <button class="btn btn-secondary" id="btn-tts-stop">⏹ Arrêter</button>
    </div>
    <div class="local-calculator">
      <strong>Calculatrice rapide :</strong>
      <input type="text" id="calc-input" placeholder="Ex: 230 * sqrt(3) / 400" style="flex:1;min-width:180px;padding:0.45rem;border:1px solid var(--border);border-radius:6px;" />
      <button class="btn" id="btn-calc">Calculer</button>
      <span id="calc-result" style="font-weight:600;"></span>
    </div>
  `;
}

function renderLesson(lesson) {
  if (!lesson) {
    return `<div class="card"><p>Aucune leçon sélectionnée.</p></div>`;
  }

  const isCompleted = state.completedLessons.has(lesson.id);

  return `
    <main class="panel">
      ${renderTools()}

      <div class="card" id="lesson-content">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
          <span style="font-size:0.85rem;font-weight:700;color:var(--accent);">${escapeHtml(lesson.id)}</span>
          <button class="btn" id="btn-toggle-complete">
            ${isCompleted ? '✓ Leçon terminée' : 'Marquer comme terminée'}
          </button>
        </div>
        <h2>${escapeHtml(lesson.title)}</h2>

        ${
          lesson.objectives?.length
            ? `<h3>Objectifs pédagogiques</h3>
               <ul>${lesson.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>`
            : ''
        }

        ${(lesson.sections || [])
          .map(
            (sec) => `
            <div class="${escapeHtml(sec.type || 'definition')}">
              <strong>${escapeHtml(sec.title || '')}</strong>
              <p>${escapeHtml(sec.content || '')}</p>
            </div>
          `
          )
          .join('')}

        ${
          lesson.exercises?.length
            ? `<h3>Exercices d'application</h3>` +
              lesson.exercises
                .map(
                  (ex, idx) => `
                <div class="exercise">
                  <strong>Exercice ${idx + 1} :</strong>
                  <p>${escapeHtml(ex.prompt)}</p>
                  <details>
                    <summary style="cursor:pointer;color:var(--primary);font-weight:600;">Voir le corrigé</summary>
                    <p style="margin-top:0.5rem;">${escapeHtml(ex.solution)}</p>
                  </details>
                </div>
              `
                )
                .join('')
            : ''
        }

        ${
          lesson.quiz?.length
            ? `<h3>Quiz d'auto-évaluation</h3>` +
              lesson.quiz
                .map((q, qIdx) => {
                  const chosen = state.quizAnswers[`${lesson.id}:${qIdx}`];
                  return `
                    <div class="question">
                      <p><strong>${qIdx + 1}. ${escapeHtml(q.question)}</strong></p>
                      <div style="display:flex;flex-direction:column;gap:0.4rem;">
                        ${q.options
                          .map(
                            (opt, oIdx) => `
                            <button
                              class="btn btn-secondary"
                              style="text-align:left;${
                                chosen === oIdx
                                  ? oIdx === q.answerIndex
                                    ? 'background:#bbf7d0;'
                                    : 'background:#fecaca;'
                                  : ''
                              }"
                              data-quiz-idx="${qIdx}"
                              data-opt-idx="${oIdx}"
                            >
                              ${escapeHtml(opt)}
                            </button>
                          `
                          )
                          .join('')}
                      </div>
                      ${
                        chosen !== undefined
                          ? `<p style="margin-top:0.5rem;font-size:0.9rem;"><em>${escapeHtml(q.explanation || '')}</em></p>`
                          : ''
                      }
                    </div>
                  `;
                })
                .join('')
            : ''
        }

        ${
          lesson.flashcards?.length
            ? `<h3>Fiches mémo (Flashcards)</h3>` +
              lesson.flashcards
                .map((fc) => {
                  const flipped = state.revealedCards.has(fc.id);
                  return `
                    <div class="flashcard" data-flip-card="${escapeHtml(fc.id)}">
                      <strong>${flipped ? 'Réponse :' : 'Question :'}</strong>
                      <p>${escapeHtml(flipped ? fc.back : fc.front)}</p>
                      <small style="color:var(--text-muted);">Cliquez pour retourner</small>
                    </div>
                  `;
                })
                .join('')
            : ''
        }
      </div>
    </main>
  `;
}

function attachEvents() {
  document.querySelectorAll('[data-select-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.currentLessonId = btn.getAttribute('data-select-lesson');
      render();
    });
  });

  const btnComplete = document.getElementById('btn-toggle-complete');
  if (btnComplete) {
    btnComplete.addEventListener('click', async () => {
      const id = state.currentLessonId;
      const nextState = !state.completedLessons.has(id);
      if (nextState) {
        state.completedLessons.add(id);
      } else {
        state.completedLessons.delete(id);
      }
      await db.progress.put({ lessonId: id, completed: nextState });
      render();
    });
  }

  document.querySelectorAll('[data-quiz-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qIdx = Number(btn.getAttribute('data-quiz-idx'));
      const oIdx = Number(btn.getAttribute('data-opt-idx'));
      state.quizAnswers[`${state.currentLessonId}:${qIdx}`] = oIdx;
      render();
    });
  });

  document.querySelectorAll('[data-flip-card]').forEach((card) => {
    card.addEventListener('click', async () => {
      const cardId = card.getAttribute('data-flip-card');
      if (state.revealedCards.has(cardId)) {
        state.revealedCards.delete(cardId);
      } else {
        state.revealedCards.add(cardId);
        await db.reviews.put({ cardId, reviewed: true });
      }
      render();
    });
  });

  const btnTtsRead = document.getElementById('btn-tts-read');
  if (btnTtsRead) {
    btnTtsRead.addEventListener('click', () => {
      const text = document.getElementById('lesson-content')?.innerText || '';
      speakText(text);
    });
  }

  const btnTtsStop = document.getElementById('btn-tts-stop');
  if (btnTtsStop) {
    btnTtsStop.addEventListener('click', () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    });
  }

  const btnCalc = document.getElementById('btn-calc');
  if (btnCalc) {
    btnCalc.addEventListener('click', () => {
      const expr = document.getElementById('calc-input')?.value || '';
      const out = document.getElementById('calc-result');
      try {
        const sanitized = expr
          .replace(/\bsqrt\b/g, 'Math.sqrt')
          .replace(/\bsin\b/g, 'Math.sin')
          .replace(/\bcos\b/g, 'Math.cos')
          .replace(/\btan\b/g, 'Math.tan')
          .replace(/\bPI\b/g, 'Math.PI');
        if (!/^[0-9+\-*/().,\sMathsqrtincoPI]+$/.test(sanitized)) {
          throw new Error('Expression invalide');
        }
        const val = Function(`"use strict"; return (${sanitized});`)();
        out.textContent = `= ${Number.isFinite(val) ? Number(val.toFixed(6)) : 'Erreur'}`;
      } catch {
        out.textContent = 'Expression invalide';
      }
    });
  }
}

function render() {
  const app = document.getElementById('app');
  const currentLesson = LESSONS_BY_ID[state.currentLessonId];
  app.innerHTML = `
    <div class="layout">
      ${renderSidebar()}
      ${renderLesson(currentLesson)}
    </div>
  `;
  attachEvents();
}

(async function init() {
  await loadSavedState();
  render();
})();