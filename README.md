# BAC F3 Niger — version GitHub Pages

Application pédagogique statique, utilisable dans un navigateur moderne. Le code est séparé des données pour faciliter les mises à jour.

## Structure

- `index.html` : point d’entrée.
- `assets/css/style.css` : styles.
- `assets/js/app.js` : logique de l’application, rendu et progression locale.
- `data/M00.json` à `data/M09.json` : catalogue et leçons de chaque module.

## Publication sur GitHub Pages

1. Créer un dépôt GitHub et téléverser le contenu de ce dossier (pas le dossier parent lui-même si tu veux que `index.html` soit à la racine).
2. Dans **Settings → Pages**, choisir **Deploy from a branch**.
3. Sélectionner la branche `main` et le dossier `/ (root)`, puis enregistrer.
4. Attendre la publication et ouvrir l’URL fournie par GitHub Pages.

Le site charge les fichiers JSON avec `fetch()` : il doit être servi par GitHub Pages ou un serveur HTTP local. L’ouverture directe de `index.html` via `file://` peut bloquer le chargement des données.

## Données et progression

La progression et les cartes mémoire restent stockées localement dans le navigateur. L’export/import de progression est conservé. Les dix fichiers JSON sont autonomes et peuvent être modifiés sans toucher au moteur de rendu.

## Contrôles effectués

- 10 modules et 75 leçons présents.
- 75 diagrammes SVG pédagogiques intégrés dans les données.
- Feedback spécifique pour les distracteurs de QCM qui utilisaient une consigne générique.
- Difficulté 1 à 3 affichée pour chaque exercice.
- Exercice de synthèse BAC F3 corrigé ajouté aux 58 leçons techniques et de préparation technique ; les 15 fondations mathématiques et les deux leçons de mathématiques pures du M06 restent centrées sur leurs objectifs propres.
- Vérification syntaxique JavaScript et validation JSON des dix modules effectuées lors de la génération.

**Limite pédagogique :** les synthèses ajoutées sont des exercices d’entraînement construits à partir des thèmes des leçons, pas des annales officielles ni une validation normative d’installation. Toute valeur de dimensionnement et toute intervention réelle doivent être vérifiées avec les documents constructeur, les normes applicables et les procédures du site.
