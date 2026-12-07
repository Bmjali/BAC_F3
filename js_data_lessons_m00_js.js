// Collez ici les objets lesson0 à lesson14 extraits de votre fichier HTML original.
export const M00_LESSONS = [
  {
    id: 'M00-L01',
    moduleId: 'M00',
    title: 'Calcul numérique, fractions, puissances et notation scientifique',
    objectives: [
      'Maîtriser les règles de calcul sur les fractions et les puissances de 10.',
      'Convertir les multiples et sous-multiples utilisés en électrotechnique (mA, kV, MW, µF).'
    ],
    prerequisites: ['Opérations arithmétiques de base'],
    sections: [
      {
        type: 'definition',
        title: 'Notation scientifique et préfixes SI',
        content: 'En électrotechnique, les grandeurs physiques couvrent de très larges échelles, du picofarad (10^-12 F) au mégawatt (10^6 W).'
      },
      {
        type: 'formula',
        title: 'Règles sur les puissances',
        content: '10^a × 10^b = 10^(a+b)   |   10^a / 10^b = 10^(a-b)   |   (10^a)^b = 10^(a×b)'
      }
    ],
    exercises: [
      {
        prompt: 'Convertir 2,5 kW en watts et 470 µF en farads.',
        solution: '2,5 kW = 2 500 W = 2,5 × 10^3 W ; 470 µF = 470 × 10^-6 F = 4,7 × 10^-4 F.'
      }
    ],
    quiz: [
      {
        question: 'Combien vaut 15 mA en ampères ?',
        options: ['0,15 A', '0,015 A', '1,5 A', '0,0015 A'],
        answerIndex: 1,
        explanation: '1 mA = 10^-3 A, donc 15 mA = 15 × 10^-3 A = 0,015 A.'
      }
    ],
    flashcards: [
      {
        id: 'fc-m00-l01-1',
        front: 'Quel est le facteur multiplicateur du préfixe micro (µ) ?',
        back: '10^-6 (un millionième)'
      }
    ],
    practicalActivities: []
  }
  // TODO: Ajouter lesson1 à lesson14 depuis votre fichier source
];