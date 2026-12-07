:root {
  --primary: #12304a;
  --primary-light: #1e4b73;
  --accent: #d97706;
  --bg: #f4f6f9;
  --surface: #ffffff;
  --text: #1e293b;
  --text-muted: #64748b;
  --border: #cbd5e1;
  --success: #15803d;
  --danger: #b91c1c;
  --radius: 8px;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background-color: var(--bg);
  color: var(--text);
  line-height: 1.6;
}

/* Mise en page principale */
.layout {
  display: grid;
  grid-template-columns: 310px 1fr;
  min-height: 100vh;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

/* Barre latérale / Syllabus */
.syllabus {
  background: var(--primary);
  color: #fff;
  padding: 1.25rem;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}

@media (max-width: 900px) {
  .syllabus {
    position: static;
    height: auto;
  }
}

.syllabus h1 {
  font-size: 1.2rem;
  margin: 0 0 0.5rem;
}

.module-group {
  margin-top: 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  padding-top: 0.75rem;
}

.module-title {
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #93c5fd;
  margin-bottom: 0.4rem;
}

.lesson-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  text-align: left;
  background: transparent;
  border: none;
  color: #e2e8f0;
  padding: 0.45rem 0.6rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
}

.lesson-btn:hover,
.lesson-btn.active {
  background: var(--primary-light);
  color: #fff;
}

/* Panneau de contenu */
.panel {
  padding: 2rem;
  max-width: 960px;
  margin: 0 auto;
  width: 100%;
}

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.5rem;
  margin-bottom: 1.25rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

/* Blocs pédagogiques */
.definition,
.formula,
.example,
.callout,
.application,
.exercise,
.question,
.activity {
  border-left: 4px solid var(--primary);
  background: #f8fafc;
  padding: 1rem 1.25rem;
  border-radius: 0 var(--radius) var(--radius) 0;
  margin: 1rem 0;
}

.formula {
  border-left-color: var(--accent);
  background: #fffbeb;
  font-family: "Courier New", Courier, monospace;
}

.example {
  border-left-color: var(--success);
  background: #f0fdf4;
}

.callout {
  border-left-color: #0284c7;
  background: #f0f9ff;
}

/* Flashcards */
.flashcard {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.25rem;
  background: var(--surface);
  cursor: pointer;
  margin: 0.75rem 0;
  transition: transform 0.15s ease;
}

.flashcard:hover {
  transform: translateY(-2px);
}

/* Outils TTS & Calculatrice locale */
.tts-tools,
.local-calculator {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  margin-bottom: 1rem;
  padding: 0.75rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

button.btn {
  background: var(--primary);
  color: #fff;
  border: none;
  padding: 0.5rem 0.9rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
}

button.btn:hover {
  background: var(--primary-light);
}

button.btn-secondary {
  background: #e2e8f0;
  color: var(--text);
}

/* Cadres multimédias / géométrie */
.video-frame,
.geo-frame {
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
}