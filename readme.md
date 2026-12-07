# BAC F3 Niger v5 — Plateforme Interactive d'Électrotechnique (75 Leçons)

Application web éducative interactive et hors-ligne conçue pour la préparation au **Baccalauréat Technologique Série F3 (Électrotechnique)** au Niger.

## Fonctionnalités

- **Programme complet en 10 modules (75 leçons)** : des fondations mathématiques (`M00`) aux travaux pratiques d'atelier (`M07`), en passant par les machines électriques, l'électronique de puissance, les automatismes et l'énergie solaire.
- **Contenu pédagogique structuré** : objectifs, prérequis, définitions, formules, exemples résolus, exercices d'application, quiz interactifs, fiches mémo (flashcards) et activités pratiques.
- **Outils intégrés** : calculatrice locale scientifique/électrotechnique et synthèse vocale (Text-to-Speech) pour l'accessibilité.
- **Sauvegarde locale automatique** : suivi de progression et révision des flashcards enregistrés directement dans le navigateur via `localStorage` (aucun serveur ou base de données externe requis).

---

## Structure du Dépôt

```text
bac-f3-niger-v5/
├── index.html                  # Point d'entrée principal de l'application
├── README.md                   # Documentation du projet
├── .gitignore                  # Fichiers ignorés par Git
├── css/
│   └── styles.css              # Feuille de style principale (mise en page, thèmes, composants)
└── js/
    ├── app.js                  # Logique d'interface, navigation, quiz, flashcards et TTS
    ├── db.js                   # Couche de persistance locale (localStorage)
    └── data/
        ├── modules.js          # Métadonnées des 10 modules (M00 à M09)
        └── lessons/
            ├── index.js        # Agrégateur de toutes les leçons
            ├── m00.js          # Leçons du Module 0 (Fondations mathématiques)
            └── m01-m09.js      # Leçons des Modules 1 à 9
```

---

## Installation et Déploiement

### Utilisation en local
1. Clonez ce dépôt :
   ```bash
   git clone https://github.com/votre-utilisateur/bac-f3-niger-v5.git
   cd bac-f3-niger-v5
   ```
2. **Important (Modules ES6)** : Parce que l'application utilise `<script type="module">`, ouvrez-la via un serveur HTTP local plutôt qu'en double-cliquant directement sur `index.html` :
   ```bash
   # Avec Python 3
   python3 -m http.server 8080
   ```
   Puis ouvrez `http://localhost:8080` dans votre navigateur.

### Hébergement sur GitHub Pages
1. Poussez tous les fichiers sur la branche `main` de votre dépôt GitHub.
2. Allez dans **Settings** > **Pages**.
3. Sous **Build and deployment**, sélectionnez **Deploy from a branch**, choisissez `main` et le dossier `/ (root)`, puis cliquez sur **Save**.
4. Votre site sera accessible à l'adresse `https://votre-utilisateur.github.io/bac-f3-niger-v5/`.

---

## Programme Couvert

| Code | Titre du Module | Leçons | Niveau |
| :--- | :--- | :---: | :--- |
| **M00** | Fondations mathématiques | 15 (`M00-L01` à `M00-L15`) | Fondation |
| **M01** | Outils mathématiques et sciences physiques appliquées | 4 (`M01-L01` à `M01-L04`) | Intermédiaire |
| **M02** | Électrotechnique et machines électriques | 5 (`M02-L01` à `M02-L05`) | Intermédiaire |
| **M03** | Électronique analogique et de puissance | 4 (`M03-L01` à `M03-L04`) | Intermédiaire |
| **M04** | Automatismes industriels et schémas électriques | 4 (`M04-L01` à `M04-L04`) | Intermédiaire |
| **M05** | Technologie, installations et énergie solaire | 4 (`M05-L01` à `M05-L04`) | Intermédiaire |
| **M06** | Mathématiques complètes, annales et sujets types BAC F3 | 4 (`M06-L01` à `M06-L04`) | Intermédiaire |
| **M07** | Travaux pratiques d’atelier : câblage, essais et mesures | 3 (`M07-L01` à `M07-L03`) | Intermédiaire |
| **M08** | Approfondissement et applications professionnelles | 16 (`M08-L01` à `M08-L16`) | Avancé |
| **M09** | Méthodologie et préparation à l’examen | 16 (`M09-L01` à `M09-L16`) | Avancé |