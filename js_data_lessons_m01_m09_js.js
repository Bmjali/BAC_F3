// Collez ici les objets lessonM01L01 à lessonM09L16 depuis votre fichier HTML original.
export const M01_TO_M09_LESSONS = [
  {
    id: 'M01-L01',
    moduleId: 'M01',
    title: 'Nombres complexes et représentation de Fresnel',
    objectives: [
      'Passer de la forme algébrique à la forme trigonométrique / polaire.',
      'Représenter une grandeur sinusoïdale par un vecteur de Fresnel.'
    ],
    prerequisites: ['Trigonométrie du cercle (M00)'],
    sections: [
      {
        type: 'definition',
        title: 'Notation complexe en électricité',
        content: 'On note j l’unité imaginaire telle que j² = -1 afin d’éviter toute confusion avec l’intensité du courant i.'
      },
      {
        type: 'formula',
        title: 'Impédances complexes',
        content: 'Z_R = R   |   Z_L = j·L·ω   |   Z_C = 1 / (j·C·ω) = -j / (C·ω)'
      }
    ],
    exercises: [],
    quiz: [],
    flashcards: [],
    practicalActivities: []
  }
  // TODO: Ajouter le reste des leçons M01 à M09 depuis votre fichier source
];