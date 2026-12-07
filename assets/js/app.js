function createLocalDatabase() {
    const read = (name) => { try {
        return JSON.parse(localStorage.getItem('bac-f3:' + name) || '{}');
    }
    catch {
        return {};
    } };
    const write = (name, data) => localStorage.setItem('bac-f3:' + name, JSON.stringify(data));
    const table = (name, key) => ({
        async get(id) { return read(name)[id]; },
        async put(record) { const all = read(name); all[record[key]] = record; write(name, all); return record[key]; },
        async toArray() { return Object.values(read(name)); },
        async bulkPut(records) { const all = read(name); for (const r of records)
            all[r[key]] = r; write(name, all); return records.length; }
    });
    const progress = table('progress', 'lessonId'), reviews = table('reviews', 'cardId');
    return { progress, reviews, async transaction(_mode, _tables, callback) { return callback(); } };
}

const db = createLocalDatabase();
const root = document.querySelector('#app');
if (!root) throw new Error('Conteneur principal #app introuvable');
let moduleSets = [];
let activeModuleIndex = 0;
let curriculum = null;
let lessons = [];
let lesson = null;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let speechChunks = [];
let speechIndex = 0;
let speechRunning = false;
function lessonSpeechText() {
    const parts = [lesson.title, ...lesson.objectives, ...(lesson.prerequisites ?? [])];
    for (const section of lesson.sections) {
        parts.push(section.title);
        for (const block of section.content) {
            if (block.term)
                parts.push(block.term);
            if (block.text)
                parts.push(block.text);
            if (block.explanation)
                parts.push(block.explanation);
            if (block.title)
                parts.push(block.title);
            if (block.steps)
                parts.push(...block.steps);
        }
    }
    return parts.join('. ').replace(/\s+/g, ' ').trim();
}
function splitSpeech(text, limit = 1500) {
    const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [text];
    const chunks = [];
    let current = '';
    for (const sentence of sentences) {
        if ((current + sentence).length > limit && current) {
            chunks.push(current.trim());
            current = '';
        }
        current += `${sentence} `;
    }
    if (current.trim())
        chunks.push(current.trim());
    return chunks;
}
function setSpeechStatus(message) {
    const status = document.querySelector('#tts-status');
    if (status)
        status.textContent = message;
}
function speakNextChunk() {
    if (!speechRunning || speechIndex >= speechChunks.length) {
        speechRunning = false;
        setSpeechStatus('Lecture terminée.');
        return;
    }
    const utterance = new SpeechSynthesisUtterance(speechChunks[speechIndex]);
    utterance.lang = 'fr-FR';
    utterance.rate = 0.95;
    utterance.onend = () => { speechIndex += 1; speakNextChunk(); };
    utterance.onerror = () => { speechRunning = false; setSpeechStatus('Lecture vocale interrompue.'); };
    window.speechSynthesis.speak(utterance);
}
function startSpeech() {
    if (!('speechSynthesis' in window)) {
        setSpeechStatus('La lecture vocale n’est pas prise en charge par ce navigateur.');
        return;
    }
    window.speechSynthesis.cancel();
    speechChunks = splitSpeech(lessonSpeechText());
    speechIndex = 0;
    speechRunning = true;
    setSpeechStatus('Lecture du cours en français…');
    speakNextChunk();
}
function pauseSpeech() {
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        setSpeechStatus('Lecture en pause.');
    }
}
function resumeSpeech() {
    if ('speechSynthesis' in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setSpeechStatus('Lecture reprise.');
    }
}
function stopSpeech() {
    speechRunning = false;
    speechChunks = [];
    speechIndex = 0;
    if ('speechSynthesis' in window)
        window.speechSynthesis.cancel();
    setSpeechStatus('Lecture arrêtée.');
}
async function exportProgress() {
    const payload = {
        schemaVersion: 1,
        app: 'BAC F3 Niger v5',
        exportedAt: new Date().toISOString(),
        progress: await db.progress.toArray(),
        reviews: await db.reviews.toArray()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bac-f3-progression-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    const status = document.querySelector('#data-status');
    if (status)
        status.textContent = 'Progression exportée.';
}
async function importProgress(file) {
    const status = document.querySelector('#data-status');
    try {
        const payload = JSON.parse(await file.text());
        if (payload.schemaVersion !== 1 || !Array.isArray(payload.progress) || !Array.isArray(payload.reviews))
            throw new Error('Format de sauvegarde non reconnu.');
        const validProgress = payload.progress.filter(x => x && typeof x.lessonId === 'string' && ['not_started', 'in_progress', 'completed'].includes(x.status) && Number.isFinite(x.attempts));
        const validReviews = payload.reviews.filter(x => x && typeof x.cardId === 'string' && typeof x.lessonId === 'string' && typeof x.dueAt === 'string' && Number.isFinite(x.intervalDays) && Number.isFinite(x.ease) && Number.isFinite(x.repetitions));
        await db.transaction('rw', db.progress, db.reviews, async () => {
            await db.progress.bulkPut(validProgress);
            await db.reviews.bulkPut(validReviews);
        });
        if (status)
            status.textContent = `Import terminé : ${validProgress.length} progression(s), ${validReviews.length} carte(s).`;
    }
    catch (error) {
        if (status)
            status.textContent = error instanceof Error ? error.message : 'Impossible de lire cette sauvegarde.';
    }
}
async function scheduleReview(cardId, lessonId, grade) {
    const previous = await db.reviews.get(cardId);
    const oldEase = previous?.ease ?? 2.5;
    const ease = Math.max(1.3, oldEase + (grade === 'again' ? -0.2 : grade === 'hard' ? -0.15 : 0.05));
    let repetitions = previous?.repetitions ?? 0;
    let intervalDays = previous?.intervalDays ?? 0;
    if (grade === 'again') {
        repetitions = 0;
        intervalDays = 1;
    }
    else if (grade === 'hard') {
        repetitions += 1;
        intervalDays = Math.max(1, Math.round((intervalDays || 1) * 1.2));
    }
    else {
        repetitions += 1;
        intervalDays = repetitions === 1 ? 1 : repetitions === 2 ? 3 : Math.max(1, Math.round((intervalDays || 3) * ease));
    }
    const dueAt = new Date(Date.now() + intervalDays * 86400000).toISOString();
    const record = { cardId, lessonId, dueAt, intervalDays, ease, repetitions };
    await db.reviews.put(record);
    const card = [...document.querySelectorAll('[data-flashcard]')].find(el => el.dataset.flashcard === cardId);
    const label = card?.querySelector('.review-status');
    if (label)
        label.textContent = `Prochaine révision : ${new Date(dueAt).toLocaleDateString('fr-FR')} (${intervalDays} j)`;
}
function attachLessonTools() {
    document.querySelector('#calc-model')?.addEventListener('change', configureCalculator);
    document.querySelector('#calc-run')?.addEventListener('click', runCalculator);
    configureCalculator();
    document.querySelector('#tts-play')?.addEventListener('click', startSpeech);
    document.querySelector('#tts-pause')?.addEventListener('click', pauseSpeech);
    document.querySelector('#tts-resume')?.addEventListener('click', resumeSpeech);
    document.querySelector('#tts-stop')?.addEventListener('click', stopSpeech);
    document.querySelector('#export-progress')?.addEventListener('click', () => void exportProgress());
    document.querySelector('#import-progress')?.addEventListener('click', () => document.querySelector('#import-file')?.click());
    document.querySelector('#import-file')?.addEventListener('change', event => {
        const file = event.currentTarget.files?.[0];
        if (file)
            void importProgress(file);
    });
    document.querySelectorAll('[data-review-grade]').forEach(button => button.addEventListener('click', () => {
        const cardId = button.dataset.reviewCard;
        const grade = button.dataset.reviewGrade;
        if (cardId)
            void scheduleReview(cardId, lesson.id, grade);
    }));
    for (const flashcard of lesson.flashcards) {
        const cardId = `${lesson.id}:${flashcard.id}`;
        void db.reviews.get(cardId).then((record) => {
            const card = [...document.querySelectorAll('[data-flashcard]')].find(el => el.dataset.flashcard === cardId);
            const label = card?.querySelector('.review-status');
            if (label && record)
                label.textContent = `Prochaine révision : ${new Date(record.dueAt).toLocaleDateString('fr-FR')} (${record.intervalDays} j)`;
        });
    }
}
const calculatorModels = {
    ohm: { labels: ['Tension U (V)', 'Résistance R (Ω)', '—'], visible: 2, calculate: (u, r) => { if (r <= 0)
            throw new Error('R doit être positive.'); const i = u / r; return `Courant I = ${i.toFixed(3)} A · Puissance P = ${(u * i).toFixed(3)} W`; } },
    ac1: { labels: ['Tension U (V)', 'Courant I (A)', 'Facteur de puissance cosφ'], visible: 3, calculate: (u, i, cos) => { if (cos < 0 || cos > 1)
            throw new Error('cosφ doit être compris entre 0 et 1.'); const apparent = u * i, active = apparent * cos, reactive = Math.sqrt(Math.max(0, apparent ** 2 - active ** 2)); return `S = ${apparent.toFixed(2)} VA · P = ${active.toFixed(2)} W · Q = ${reactive.toFixed(2)} var`; } },
    ac3: { labels: ['Tension composée U (V)', 'Courant de ligne I (A)', 'Facteur de puissance cosφ'], visible: 3, calculate: (u, i, cos) => { if (cos < 0 || cos > 1)
            throw new Error('cosφ doit être compris entre 0 et 1.'); const apparent = Math.sqrt(3) * u * i, active = apparent * cos, reactive = Math.sqrt(Math.max(0, apparent ** 2 - active ** 2)); return `S = ${apparent.toFixed(2)} VA · P = ${active.toFixed(2)} W · Q = ${reactive.toFixed(2)} var`; } },
    buck: { labels: ['Tension d’entrée Vin (V)', 'Rapport cyclique α (0 à 1)', '—'], visible: 2, calculate: (vin, alpha) => { if (alpha < 0 || alpha > 1)
            throw new Error('α doit être compris entre 0 et 1.'); return `Tension de sortie idéale Vout = ${(vin * alpha).toFixed(3)} V`; } },
    boost: { labels: ['Tension d’entrée Vin (V)', 'Rapport cyclique α (0 à 1)', '—'], visible: 2, calculate: (vin, alpha) => { if (alpha < 0 || alpha >= 1)
            throw new Error('α doit être compris entre 0 inclus et 1 exclu.'); return `Tension de sortie idéale Vout = ${(vin / (1 - alpha)).toFixed(3)} V`; } },
    pv: { labels: ['Énergie quotidienne (kWh/j)', 'HSP (h/j)', 'Ratio de performance PR'], visible: 3, calculate: (energy, hsp, pr) => { if (energy < 0 || hsp <= 0 || pr <= 0 || pr > 1)
            throw new Error('Vérifie E, HSP et PR (0<PR≤1).'); return `Puissance crête théorique Ppv ≈ ${(energy / (hsp * pr)).toFixed(3)} kWc`; } },
    slip: { labels: ['Vitesse synchrone ns (tr/min)', 'Vitesse rotorique n (tr/min)', '—'], visible: 2, calculate: (ns, n) => { if (ns <= 0 || n < 0)
            throw new Error('Vitesses non valides.'); return `Glissement g = ${((ns - n) / ns * 100).toFixed(3)} %`; } },
    rc: { labels: ['Résistance R (kΩ)', 'Capacité C (µF)', '—'], visible: 2, calculate: (r, c) => { if (r <= 0 || c <= 0)
            throw new Error('R et C doivent être positives.'); const tau = r * c / 1000, fc = 1 / (2 * Math.PI * tau); return `τ = ${tau.toFixed(6)} s · fc = ${fc.toFixed(3)} Hz`; } },
    impedance: { labels: ['Résistance R (Ω)', 'Réactance inductive XL (Ω)', 'Réactance capacitive XC (Ω)'], visible: 3, calculate: (r, xl, xc) => { const x = xl - xc, z = Math.hypot(r, x), angle = Math.atan2(x, r) * 180 / Math.PI; if (z === 0)
            throw new Error('Impédance nulle : données à vérifier.'); return `Z = ${z.toFixed(3)} Ω · φ = ${angle.toFixed(2)}° · X = ${x.toFixed(3)} Ω`; } }
};
function configureCalculator() {
    const select = document.querySelector('#calc-model');
    if (!select)
        return;
    const model = calculatorModels[select.value];
    if (!model)
        return;
    for (let i = 0; i < 3; i++) {
        const label = document.querySelector(`#calc-field-${i}`);
        const caption = document.querySelector(`#calc-label-${i}`);
        if (label)
            label.hidden = i >= model.visible;
        if (caption)
            caption.textContent = model.labels[i];
    }
    const output = document.querySelector('#calc-result');
    if (output)
        output.textContent = 'Renseigne les valeurs puis lance le calcul.';
}
function runCalculator() {
    const modelName = document.querySelector('#calc-model')?.value ?? 'ohm';
    const model = calculatorModels[modelName];
    const output = document.querySelector('#calc-result');
    if (!model || !output)
        return;
    const values = [0, 1, 2].map(i => Number(document.querySelector(`#calc-${i}`)?.value));
    if (values.slice(0, model.visible).some(v => !Number.isFinite(v))) {
        output.textContent = 'Saisis des valeurs numériques valides.';
        return;
    }
    try {
        output.textContent = model.calculate(values[0], values[1], values[2]);
    }
    catch (error) {
        output.textContent = error instanceof Error ? error.message : 'Calcul impossible.';
    }
}

function lessonMasteryGuide() {
    const goals = (lesson.objectives ?? []).slice(0, 5);
    const sections = (lesson.sections ?? []).map(x => x.title).slice(0, 6);
    const first = lesson.exercises?.[0];
    const practical = lesson.practicalActivities?.[0];
    return `<section class="mastery-guide">
      <h3>Guide de maîtrise de la leçon</h3>
      <p><strong>Progression conseillée :</strong> avance dans l’ordre du cours, note les grandeurs et unités, puis refais les calculs sans regarder la correction.</p>
      <ol>${sections.map(x => `<li>À maîtriser : <strong>${esc(x)}</strong> — reformule la notion et explique à quoi elle sert.</li>`).join('')}</ol>
      <p><strong>Auto-évaluation :</strong> ${goals.map(x => esc(x)).join(' · ')}</p>
      ${first ? `<details class="exercise"><summary>Défi de départ — ${esc(first.prompt)}</summary><div class="answer"><strong>${esc(first.correction?.answer ?? 'Consulte la correction de l’exercice.')}</strong><p>${esc(first.correction?.explanation ?? '')}</p></div></details>` : ''}
      ${practical ? `<p><strong>Transfert professionnel :</strong> ${esc(practical.title)}. Réalise l’activité en respectant strictement les consignes de sécurité et les limites de ton matériel.</p>` : ''}
      <p class="muted">Critère de réussite : savoir expliquer la démarche, refaire un exercice analogue sans aide et vérifier la cohérence du résultat (unité, ordre de grandeur, signe et hypothèses).</p>
    </section>`;
}


function lessonResources() {
    const title = lesson.title;
    const query = encodeURIComponent(`${title} cours explication français`);
    const ytSearch = `https://www.youtube.com/results?search_query=${query}`;
    const mathLessons = /^M00-L(0[1-9]|1[0-4])$/.test(lesson.id) ||
      ['M01-L01','M01-L02','M01-L03','M02-L01','M03-L01','M03-L03'].includes(lesson.id);
    const geoLessons = /^M00-L(0[1-9]|1[1-4])$/.test(lesson.id) ||
      ['M01-L01','M01-L02','M01-L03','M02-L01','M03-L01','M03-L03','M04-L01'].includes(lesson.id);
    const geoUrl = 'https://www.geogebra.org/graphing?lang=fr';
    const khan = /^M00-L/.test(lesson.id) || ['M01-L01','M01-L02','M01-L03','M06-L01','M06-L02'].includes(lesson.id);
    const khanUrl = /^M00-L(0[1-5])$/.test(lesson.id) ? 'https://fr.khanacademy.org/math/arithmetic' :
      /^M00-L(06|07|08|09|10)$/.test(lesson.id) ? 'https://fr.khanacademy.org/math/algebra' :
      ['M00-L11','M00-L12','M00-L13'].includes(lesson.id) ? 'https://fr.khanacademy.org/math/trigonometry' :
      ['M00-L14','M06-L01'].includes(lesson.id) ? 'https://fr.khanacademy.org/math/algebra2' :
      ['M00-L15','M01-L01'].includes(lesson.id) ? 'https://fr.khanacademy.org/math/algebra-home/alg-complex-numbers/alg-the-complex-numbers' :
      lesson.id === 'M01-L02' ? 'https://fr.khanacademy.org/math/calculus-home/integral-calculus' :
      lesson.id === 'M01-L03' ? 'https://fr.khanacademy.org/math/calculus-home/differential-equations' :
      lesson.id === 'M06-L02' ? 'https://fr.khanacademy.org/math/statistics-probability' : '';
    // Direct embeds are limited to videos whose topic/title was verified during research.
    const verifiedVideos = {
      'M02-L05':'Uh-q4AeO9W8',
      'M04-L02':'sn7G4rEM3m8',
      'M04-L03':'sn7G4rEM3m8',
      'M05-L03':'Fdxa1RGVEG4',
      'M08-L03':'Fdxa1RGVEG4',
      'M08-L11':'Fdxa1RGVEG4',
      'M03-L01':'jlqgO6_NSyc',
      'M05-L02':'bF-VJGYVCRI',
      'M09-L09':'bF-VJGYVCRI',
      'M07-L03':'fLSAmm316ZM'
    };
    const videoId = verifiedVideos[lesson.id];
    const embed = videoId ? `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${videoId}?rel=0" title="Vidéo pédagogique : ${esc(title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="video-fallback">Si le lecteur ne démarre pas depuis un fichier local, ouvre la vidéo sur YouTube.</p>` : '';
    return `<section class="course-section resources">
      <h3>Vidéos et outils interactifs</h3>
      <p>Ressources complémentaires associées à cette leçon. Les vidéos et les outils en ligne nécessitent Internet ; le cours, les exercices et les révisions restent locaux.</p>
      ${embed}
      <div class="resource-grid">
        <div class="resource-card"><strong>Vidéo de cours correspondante</strong><p>Recherche ciblée sur le titre exact de cette leçon, en français. Vérifie le niveau, les unités et les conventions avant de réutiliser une méthode.</p><div class="resource-links"><a href="${ytSearch}" target="_blank" rel="noopener noreferrer">Voir les vidéos YouTube</a></div></div>
        ${khan && khanUrl ? `<div class="resource-card"><strong>Khan Academy</strong><p>Leçons et exercices complémentaires pour consolider les prérequis mathématiques.</p><div class="resource-links"><a href="${khanUrl}" target="_blank" rel="noopener noreferrer">Ouvrir le cours Khan Academy</a></div></div>` : ''}
        ${geoLessons ? `<div class="resource-card"><strong>GeoGebra — visualisation</strong><p>À utiliser pour construire une représentation, faire varier les paramètres et vérifier graphiquement une relation. Ce n’est pas un substitut à la démonstration.</p><div class="resource-links"><a href="${geoUrl}" target="_blank" rel="noopener noreferrer">Ouvrir GeoGebra</a></div></div>` : ''}
      </div>
      ${geoLessons ? `<h4>Laboratoire GeoGebra intégré</h4><p class="muted">L’outil ci-dessous est chargé depuis GeoGebra et nécessite une connexion. Si l’intégration est bloquée par le navigateur, utilise le lien d’ouverture.</p><iframe class="geo-frame" src="${geoUrl}" title="GeoGebra pour ${esc(title)}" loading="lazy" allowfullscreen></iframe>` : ''}
    </section>`;
}

function sanitizeInlineSvg(source) {
    if (typeof source !== 'string' || source.length > 50000) return '';
    const parsed = new DOMParser().parseFromString(source, 'image/svg+xml');
    const rootSvg = parsed.documentElement;
    if (!rootSvg || rootSvg.localName !== 'svg' || rootSvg.namespaceURI !== 'http://www.w3.org/2000/svg' || parsed.querySelector('parsererror')) return '';
    const allowedTags = new Set(['svg','g','rect','circle','ellipse','line','polyline','polygon','path','text','tspan','title','desc','defs','marker']);
    const allowedAttrs = new Set(['xmlns','viewBox','width','height','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-dasharray','opacity','transform','text-anchor','font-size','font-weight','font-family','dominant-baseline','marker-end','marker-start','markerWidth','markerHeight','refX','refY','orient','id','role','aria-label']);
    for (const node of [...rootSvg.querySelectorAll('*')].reverse()) {
        if (!allowedTags.has(node.localName) || node.namespaceURI !== 'http://www.w3.org/2000/svg') { node.remove(); continue; }
        for (const attr of [...node.attributes]) {
            if (!allowedAttrs.has(attr.name)) { node.removeAttribute(attr.name); continue; }
            if (/url\s*\(/i.test(attr.value) && !/^url\(#[A-Za-z0-9_-]+\)$/.test(attr.value)) node.removeAttribute(attr.name);
            if (/javascript:|data:|https?:|\bon[a-z]+\s*=/i.test(attr.value)) node.removeAttribute(attr.name);
        }
    }
    for (const attr of [...rootSvg.attributes]) {
        if (!allowedAttrs.has(attr.name)) rootSvg.removeAttribute(attr.name);
        else if (/url\s*\(/i.test(attr.value) && !/^url\(#[A-Za-z0-9_-]+\)$/.test(attr.value)) rootSvg.removeAttribute(attr.name);
    }
    return new XMLSerializer().serializeToString(rootSvg);
}
function renderBlock(block) {
    const text = esc(block.text);
    if (block.kind === 'diagram') {
        const svg = sanitizeInlineSvg(block.svg);
        return svg ? `<figure class="diagram"><h4>${esc(block.title || 'Schéma pédagogique')}</h4>${svg}${block.caption ? `<figcaption>${esc(block.caption)}</figcaption>` : ''}</figure>` : `<aside class="callout"><strong>Schéma indisponible</strong><p>Le dessin de cette leçon n’a pas pu être validé.</p></aside>`;
    }
    if (block.kind === 'definition')
        return `<div class="definition"><strong>${esc(block.term)}</strong><p>${text}</p></div>`;
    if (block.kind === 'formula')
        return `<div class="formula"><strong>${text}</strong>${block.explanation ? `<p>${esc(block.explanation)}</p>` : ''}</div>`;
    if (block.kind === 'callout')
        return `<aside class="callout"><strong>${esc(block.title)}</strong><p>${text}</p></aside>`;
    if (block.kind === 'example')
        return `<div class="example"><h4>${esc(block.title)}</h4><ol>${(block.steps ?? []).map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`;
    if (block.kind === 'bullet')
        return `<p class="bullet">• ${text}</p>`;
    if (block.kind === 'professional_application')
        return `<aside class="application"><strong>${esc(block.title)}</strong><p>${text}</p></aside>`;
    return `<p>${text}</p>`;
}
function render() {
    root.innerHTML = `
    <main class="shell">
      <header class="topbar"><span class="brand">BAC F3 Niger</span><div class="topbar-actions"><span class="version">v5 · Parcours enrichi</span><button class="tool-button" id="export-progress">Exporter</button><button class="tool-button" id="import-progress">Importer</button><input id="import-file" type="file" accept="application/json,.json" hidden><span id="data-status" class="tool-status" aria-live="polite"></span></div></header>
      <section class="hero compact"><p class="eyebrow">PARCOURS BAC F3 · ${esc(curriculum.id)}</p><h1>Apprendre, comprendre et réussir.</h1><p>${esc(curriculum.title)} · ${curriculum.lessons.filter(l => l.status === 'developed').length} leçon(s) disponible(s) sur ${curriculum.lessons.length} prévues dans ce module.</p><label class="module-picker">Choisir un module <select id="module-select">${moduleSets.map((m, i) => `<option value="${i}" ${i === activeModuleIndex ? 'selected' : ''}>${esc(m.catalog.id)} · ${esc(m.catalog.title)}</option>`).join('')}</select></label><div class="status"><span class="dot"></span> Contenu local chargé · utilisable sans réseau</div></section>
      <section class="layout">
        <aside class="panel syllabus"><h2>Parcours du module</h2><p class="muted">Les leçons sont publiées progressivement après rédaction et vérification.</p><ol>${curriculum.lessons.map((l, i) => `<li class="lesson-row ${l.id === lesson.id ? 'active' : ''} ${l.status === 'developed' ? 'available' : ''}"><button class="lesson-select" data-lesson="${l.id}" ${l.status !== 'developed' ? 'disabled' : ''}><span class="lesson-index">${String(i + 1).padStart(2, '0')}</span><span><strong>${esc(l.title)}</strong><small>${l.status === 'developed' ? 'Leçon disponible' : 'En préparation'} · ${l.estimatedMinutes} min</small></span></button></li>`).join('')}</ol></aside>
        <article class="panel lesson"><div class="lesson-meta"><span>LEÇON ${String(curriculum.lessons.findIndex(l => l.id === lesson.id) + 1).padStart(2, '0')} / ${curriculum.lessons.length}</span><span>${lesson.estimatedMinutes} minutes</span></div><h2>${esc(lesson.title)}</h2><p class="muted">À la fin de cette leçon, tu dois pouvoir :</p><ul class="objectives">${lesson.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul>${lesson.prerequisites?.length ? `<p class="muted"><strong>Prérequis :</strong> ${lesson.prerequisites.map(esc).join(' · ')}</p>` : ''}
          <section class="tts-tools" aria-label="Lecture audio du cours"><strong>Écouter le cours</strong><div class="tts-buttons"><button class="tool-button" id="tts-play">Lire</button><button class="tool-button" id="tts-pause">Pause</button><button class="tool-button" id="tts-resume">Reprendre</button><button class="tool-button" id="tts-stop">Arrêter</button></div><p id="tts-status" class="muted" aria-live="polite">Lecture vocale disponible selon le navigateur et les voix installées.</p></section>
          ${lessonMasteryGuide()}
          ${lessonResources()}
          <section class="course-section local-calculator"><h3>Calculatrice et mini-simulateur hors connexion</h3><p class="muted">Outil local de vérification rapide. Les modèles sont idéalisés : vérifie toujours les hypothèses du cours.</p><label class="calc-model-label">Modèle <select id="calc-model"><option value="ohm">Loi d’Ohm / puissance DC</option><option value="ac1">Puissances monophasées</option><option value="ac3">Puissances triphasées équilibrées</option><option value="impedance">Impédance R–L–C série</option><option value="buck">Hacheur Buck idéal</option><option value="boost">Hacheur Boost idéal</option><option value="pv">Pré-dimensionnement photovoltaïque</option><option value="slip">Glissement moteur asynchrone</option><option value="rc">Constante de temps RC</option></select></label><div class="calc-grid"><label id="calc-field-0"><span id="calc-label-0">Tension U (V)</span><input id="calc-0" type="number" step="any" value="24"></label><label id="calc-field-1"><span id="calc-label-1">Résistance R (Ω)</span><input id="calc-1" type="number" step="any" value="8"></label><label id="calc-field-2"><span id="calc-label-2">—</span><input id="calc-2" type="number" step="any" value="0.8"></label></div><button class="primary" id="calc-run">Calculer</button><p id="calc-result" class="calc-result" aria-live="polite">I = 3 A · P = 72 W</p></section>
          <div class="lesson-content">${lesson.sections.map(s => `<section class="course-section"><h3>${esc(s.title)}</h3>${s.content.map(renderBlock).join('')}</section>`).join('')}</div>
          ${lesson.practicalActivities?.length ? `<section class="course-section"><h3>Activité pratique / atelier</h3>${lesson.practicalActivities.map(a => `<div class="activity"><h4>${esc(a.title)}</h4><ol>${a.instructions.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${a.safety?.length ? `<aside class="callout"><strong>Sécurité</strong><ul>${a.safety.map(x => `<li>${esc(x)}</li>`).join('')}</ul></aside>` : ''}</div>`).join('')}</section>` : ''}
                     ${lesson.bacSynthesis ? `<section class="course-section synthesis"><h3>${esc(lesson.bacSynthesis.title)}</h3><p><strong>Difficulté ${lesson.bacSynthesis.difficulty}/3 · ${lesson.bacSynthesis.durationMinutes} min</strong></p><p>${esc(lesson.bacSynthesis.scenario)}</p><h4>Travail demandé</h4><ol>${lesson.bacSynthesis.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ol><details class="exercise"><summary>Ouvrir la correction complète</summary><div class="answer">${lesson.bacSynthesis.correction.map(c => `<h4>${esc(c.step)}</h4><p>${esc(c.detail)}</p>`).join('')}<p><strong>Conclusion : ${esc(lesson.bacSynthesis.finalAnswer)}</strong></p></div></details></section>` : ''}
           <section class="course-section"><h3>Exercices corrigés</h3><p class="muted">Essaie chaque question avant d'ouvrir sa correction.</p>${lesson.exercises.map((e, i) => `<details class="exercise"><summary>Exercice ${i + 1} · ${esc(e.prompt)} <span class=\"difficulty\">Difficulté ${Number(e.difficulty) || 1}/3</span></summary><div class="answer"><strong>Correction : ${esc(e.correction.answer ?? 'Voir la méthode')}</strong><p>${esc(e.correction.explanation)}</p></div></details>`).join('')}</section>
          <section class="course-section quiz-section"><h3>Vérifie ta compréhension</h3><p class="muted">${lesson.quiz.length} questions · une seule bonne réponse par question.</p>${lesson.quiz.map((q, i) => `<fieldset class="question" data-question="${q.id}"><legend>${i + 1}. ${esc(q.prompt)}</legend>${q.choices.map(c => `<label class="choice"><input type="radio" name="${q.id}" value="${c.id}"><span>${esc(c.text)}</span></label>`).join('')}<div class="feedback" id="feedback-${q.id}" aria-live="polite"></div></fieldset>`).join('')}<button class="primary" id="check-quiz">Corriger mon quiz</button><div id="quiz-result" class="quiz-result" aria-live="polite"></div></section>
          <section class="course-section"><h3>Cartes mémoire</h3><div class="flashcards">${lesson.flashcards.map((f, i) => { const cardId = `${lesson.id}:${f.id}`; return `<details class="flashcard" data-flashcard="${esc(cardId)}"><summary>Carte ${i + 1} · ${esc(f.front)}</summary><p>${esc(f.back)}</p><div class="review-controls"><button class="tool-button" data-review-card="${esc(cardId)}" data-review-grade="again">À revoir</button><button class="tool-button" data-review-card="${esc(cardId)}" data-review-grade="hard">Difficile</button><button class="tool-button" data-review-card="${esc(cardId)}" data-review-grade="good">Acquis</button></div><small class="review-status" aria-live="polite">Non planifiée</small></details>`; }).join('')}</div></section>
          <button class="secondary" id="mark-complete">Marquer la leçon comme terminée</button><p id="save-status" class="muted" aria-live="polite"></p>
        </article>
      </section>
      <footer>BAC F3 Niger v5 · ${esc(curriculum.id)} · Les contenus pédagogiques sont stockés localement.</footer>
    </main>`;
    document.querySelector('#module-select')?.addEventListener('change', event => { stopSpeech(); const index = Number(event.currentTarget.value); const selectedModule = moduleSets[index]; if (!selectedModule)
        return; activeModuleIndex = index; curriculum = selectedModule.catalog; lessons = selectedModule.lessons; lesson = lessons[0]; render(); void db.progress.get(lesson.id).then((existing) => db.progress.put({ ...existing, lessonId: lesson.id, status: existing?.status === 'completed' ? 'completed' : 'in_progress', attempts: existing?.attempts ?? 0, lastOpenedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })); });
    document.querySelectorAll('[data-lesson]').forEach(button => button.addEventListener('click', () => { const selected = lessons.find(item => item.id === button.dataset.lesson); if (selected) {
        stopSpeech();
        lesson = selected;
        render();
        void db.progress.get(lesson.id).then((existing) => db.progress.put({ ...existing, lessonId: lesson.id, status: existing?.status === 'completed' ? 'completed' : 'in_progress', attempts: existing?.attempts ?? 0, lastOpenedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
    } }));
    document.querySelector('#check-quiz')?.addEventListener('click', gradeQuiz);
    document.querySelector('#mark-complete')?.addEventListener('click', markComplete);
    attachLessonTools();
}
function gradeQuiz() {
    let score = 0;
    let answered = 0;
    for (const q of lesson.quiz) {
        const selected = document.querySelector(`input[name="${q.id}"]:checked`);
        const feedback = document.querySelector(`#feedback-${q.id}`);
        if (!selected) {
            feedback.innerHTML = '<span class="incorrect">Question non répondue.</span>';
            continue;
        }
        answered++;
        const choice = q.choices.find(c => c.id === selected.value);
        const correct = selected.value === q.correctChoiceId;
        if (correct)
            score++;
        feedback.innerHTML = `<strong class="${correct ? 'correct' : 'incorrect'}">${correct ? 'Bonne réponse' : 'À revoir'}</strong><p>${esc(choice.feedback)}</p><p>${esc(q.explanation)}</p>`;
    }
    const percent = Math.round(score / lesson.quiz.length * 100);
    document.querySelector('#quiz-result').innerHTML = `<strong>Résultat : ${score}/${lesson.quiz.length} (${percent} %)</strong><p>${answered < lesson.quiz.length ? `Tu as répondu à ${answered} question(s) sur ${lesson.quiz.length}. ` : ''}${percent >= lesson.assessment.passThreshold ? 'Seuil atteint : tu peux poursuivre.' : 'Revois les explications puis recommence.'}</p>`;
    void db.progress.get(lesson.id).then((existing) => db.progress.put({ lessonId: lesson.id, status: percent >= lesson.assessment.passThreshold || existing?.status === 'completed' ? 'completed' : 'in_progress', bestScore: Math.max(existing?.bestScore ?? 0, percent), attempts: (existing?.attempts ?? 0) + 1, lastOpenedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
}
async function markComplete() {
    const existing = await db.progress.get(lesson.id);
    await db.progress.put({ ...existing, lessonId: lesson.id, status: 'completed', attempts: existing?.attempts ?? 0, lastOpenedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    document.querySelector('#save-status').textContent = 'Progression enregistrée sur cet appareil.';
}

async function init() {
    const ids = Array.from({ length: 10 }, (_, i) => `M${String(i).padStart(2, '0')}`);
    moduleSets = await Promise.all(ids.map(async id => {
        const response = await fetch(`./data/${id}.json`);
        if (!response.ok) throw new Error(`Impossible de charger data/${id}.json (${response.status})`);
        const data = await response.json();
        return { catalog: data.catalog, lessons: data.lessons };
    }));
    curriculum = moduleSets[activeModuleIndex].catalog;
    lessons = moduleSets[activeModuleIndex].lessons;
    lesson = lessons[0];
    render();
    void db.progress.get(lesson.id).then(existing => db.progress.put({ ...existing, lessonId: lesson.id, status: existing?.status === 'completed' ? 'completed' : 'in_progress', attempts: existing?.attempts ?? 0, lastOpenedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
}
init().catch(error => {
    console.error(error);
    root.innerHTML = `<main class="shell"><section class="panel"><h1>Chargement impossible</h1><p>${esc(error.message)}</p><p>Vérifie que le dossier <code>data/</code> et les dix fichiers JSON sont bien publiés avec index.html.</p></section></main>`;
});
