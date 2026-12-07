export const MODULES = [
  {
    id: 'M00',
    code: 'M00',
    title: 'Fondations mathématiques',
    level: 'foundation',
    lessonIds: Array.from({ length: 15 }, (_, i) => `M00-L${String(i + 1).padStart(2, '0')}`)
  },
  {
    id: 'M01',
    code: 'M01',
    title: 'Outils mathématiques et sciences physiques appliquées',
    level: 'intermediate',
    lessonIds: ['M01-L01', 'M01-L02', 'M01-L03', 'M01-L04']
  },
  {
    id: 'M02',
    code: 'M02',
    title: 'Électrotechnique et machines électriques',
    level: 'intermediate',
    lessonIds: ['M02-L01', 'M02-L02', 'M02-L03', 'M02-L04', 'M02-L05']
  },
  {
    id: 'M03',
    code: 'M03',
    title: 'Électronique analogique et de puissance',
    level: 'intermediate',
    lessonIds: ['M03-L01', 'M03-L02', 'M03-L03', 'M03-L04']
  },
  {
    id: 'M04',
    code: 'M04',
    title: 'Automatismes industriels et schémas électriques',
    level: 'intermediate',
    lessonIds: ['M04-L01', 'M04-L02', 'M04-L03', 'M04-L04']
  },
  {
    id: 'M05',
    code: 'M05',
    title: 'Technologie, installations et énergie solaire',
    level: 'intermediate',
    lessonIds: ['M05-L01', 'M05-L02', 'M05-L03', 'M05-L04']
  },
  {
    id: 'M06',
    code: 'M06',
    title: 'Mathématiques complètes, annales et sujets types BAC F3',
    level: 'intermediate',
    lessonIds: ['M06-L01', 'M06-L02', 'M06-L03', 'M06-L04']
  },
  {
    id: 'M07',
    code: 'M07',
    title: 'Travaux pratiques d’atelier : câblage, essais et mesures',
    level: 'intermediate',
    lessonIds: ['M07-L01', 'M07-L02', 'M07-L03']
  },
  {
    id: 'M08',
    code: 'M08',
    title: 'Approfondissement et applications professionnelles',
    level: 'advanced',
    lessonIds: Array.from({ length: 16 }, (_, i) => `M08-L${String(i + 1).padStart(2, '0')}`)
  },
  {
    id: 'M09',
    code: 'M09',
    title: 'Méthodologie et préparation à l’examen',
    level: 'advanced',
    lessonIds: Array.from({ length: 16 }, (_, i) => `M09-L${String(i + 1).padStart(2, '0')}`)
  }
];