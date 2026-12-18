import type { CardKind, StudyCard, SubjectId, Topic } from '../types/study';
import { CH5_CARDS } from './ch5Complex';
import { CH6_CARDS } from './ch6Algebraic';
import { CH7_CARDS } from './ch7Polynomials';
import { CH8_CARDS } from './ch8Matrices';
import { CH9_CARDS } from './ch9Systems';

export const SUBJECT_LABELS: Record<SubjectId, string> = {
  ch5: 'Глава 5',
  ch6: 'Глава 6',
  ch7: 'Глава 7',
  ch8: 'Глава 8',
  ch9: 'Глава 9',
};

export const CHAPTER_TITLES: Record<SubjectId, string> = {
  ch5: 'Глава 5. Комплексные числа',
  ch6: 'Глава 6. Группа. Кольцо. Поле',
  ch7: 'Глава 7. Многочлены',
  ch8: 'Глава 8. Матрицы и определители',
  ch9: 'Глава 9. Системы линейных уравнений',
};

export const KIND_LABELS: Record<CardKind, string> = {
  theorem: 'Теорема',
  corollary: 'Следствие',
  lemma: 'Лемма',
  definition: 'Определение',
  property: 'Свойство',
};

export const TOPICS: Topic[] = [
  // Глава 5
  {
    id: 'ch5-construction',
    chapter: '5.1–5.2',
    subject: 'ch5',
    title: 'Построение ℂ и алгебраическая форма',
    shortTitle: 'Построение ℂ',
    pages: 'стр. 103–107',
    description: 'Определения 5.1–5.2, вложение ℝ в ℂ, мнимая единица i, сопряжённое число и модуль.',
  },
  {
    id: 'ch5-trig',
    chapter: '5.3',
    subject: 'ch5',
    title: 'Тригонометрическая, экспоненциальная формы и Муавр',
    shortTitle: 'Муавр и формы',
    pages: 'стр. 107–110',
    description: 'Умножение и деление (5.7, 5.9), формула Муавра (5.8), неравенства треугольника.',
  },
  {
    id: 'ch5-roots',
    chapter: '5.4–5.5',
    subject: 'ch5',
    title: 'Извлечение корней и корни из единицы',
    shortTitle: 'Корни n-й степени',
    pages: 'стр. 111–113',
    description: 'Определение 5.3, теоремы 5.1 и 5.2 с доказательствами, свойства корней из единицы.',
  },

  // Глава 6
  {
    id: 'ch6-relations',
    chapter: '6.1–6.4',
    subject: 'ch6',
    title: 'Отношения, отображения и операции',
    shortTitle: 'Отображения',
    pages: 'стр. 114–119',
    description: 'Определения 6.1–6.14, теоремы 6.1 и 6.2 о единственности нейтрального и симметричного.',
  },
  {
    id: 'ch6-groups',
    chapter: '6.5',
    subject: 'ch6',
    title: 'Группы, подгруппы и циклические группы',
    shortTitle: 'Группы',
    pages: 'стр. 119–122',
    description: 'Определения 6.15–6.17, свойства 1°–3°, критерий подгруппы (теорема 6.3).',
  },
  {
    id: 'ch6-rings-fields',
    chapter: '6.6–6.7',
    subject: 'ch6',
    title: 'Кольца, подкольца, поля и подполя',
    shortTitle: 'Кольца и поля',
    pages: 'стр. 122–126',
    description: 'Определения 6.18–6.21, свойства колец и полей, критерии подкольца (6.4) и подполя (6.5).',
  },

  // Глава 7
  {
    id: 'ch7-division',
    chapter: '7.1–7.4',
    subject: 'ch7',
    title: 'Операции, деление с остатком и делимость',
    shortTitle: 'Деление с остатком',
    pages: 'стр. 127–134',
    description: 'Следствия 7.1–7.4, теорема 7.1, свойства делимости 1°–11° с доказательствами.',
  },
  {
    id: 'ch7-gcd',
    chapter: '7.5–7.6',
    subject: 'ch7',
    title: 'НОД, алгоритм Евклида и взаимная простота',
    shortTitle: 'НОД и Евклид',
    pages: 'стр. 134–139',
    description: 'Теоремы 7.2–7.6, лемма 7.1, свойства 1°–3° взаимно простых многочленов.',
  },
  {
    id: 'ch7-roots',
    chapter: '7.7–7.9',
    subject: 'ch7',
    title: 'Корни, Безу, схема Горнера и кратность',
    shortTitle: 'Безу и кратность',
    pages: 'стр. 139–142',
    description: 'Теорема Безу (7.7), следствие 7.5, схема Горнера, теорема 7.8 о производной.',
  },
  {
    id: 'ch7-fta',
    chapter: '7.10–7.11',
    subject: 'ch7',
    title: 'Основная теорема алгебры и следствия над ℂ',
    shortTitle: 'ОТА и следствия',
    pages: 'стр. 142–146',
    description: 'Теоремы 7.9–7.10, следствия 7.6–7.10 (разложение, Лагранж, Виета).',
  },
  {
    id: 'ch7-real-rational',
    chapter: '7.12–7.14',
    subject: 'ch7',
    title: 'Многочлены над ℝ и простейшие дроби',
    shortTitle: 'Дроби и ℝ[x]',
    pages: 'стр. 146–153',
    description: 'Следствия 7.11–7.13, теоремы 7.11 (неприводимые) и 7.12 (простейшие дроби).',
  },

  // Глава 8
  {
    id: 'ch8-matrices',
    chapter: '8.1–8.5',
    subject: 'ch8',
    title: 'Матрицы, операции и транспонирование',
    shortTitle: 'Матрицы',
    pages: 'стр. 154–166',
    description: 'Теоремы 8.1–8.4, умножение матриц, элементарные преобразования, (AB)ᵀ = BᵀAᵀ.',
  },
  {
    id: 'ch8-permutations-det',
    chapter: '8.6–8.7',
    subject: 'ch8',
    title: 'Перестановки, определитель и его свойства',
    shortTitle: 'Перестановки и det',
    pages: 'стр. 166–175',
    description: 'Теоремы 8.5–8.7, следствие 8.1, определение 8.9 и свойства 1°–10° определителей.',
  },
  {
    id: 'ch8-laplace-inverse',
    chapter: '8.8–8.11',
    subject: 'ch8',
    title: 'Лаплас, det(AB) и обратная матрица',
    shortTitle: 'Лаплас и A⁻¹',
    pages: 'стр. 175–182',
    description: 'Теоремы 8.8–8.12, следствие 8.2, леммы 8.1–8.3 и свойства обратных матриц.',
  },

  // Глава 9
  {
    id: 'ch9-systems',
    chapter: '9.1–9.3',
    subject: 'ch9',
    title: 'Системы линейных уравнений, Крамер и Гаусс',
    shortTitle: 'СЛУ, Крамер, Гаусс',
    pages: 'стр. 183–192',
    description: 'Определения 9.1–9.3, леммы 9.1–9.3, теоремы 9.1–9.2 (Крамера) и метод Гаусса.',
  },
];

export const SEED_CARDS: StudyCard[] = [
  ...CH5_CARDS,
  ...CH6_CARDS,
  ...CH7_CARDS,
  ...CH8_CARDS,
  ...CH9_CARDS,
];

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t])
);
