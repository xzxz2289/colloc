export type SubjectId = 'ch5' | 'ch6' | 'ch7' | 'ch8' | 'ch9';

export type CardKind = 'theorem' | 'corollary' | 'lemma' | 'definition' | 'property';

export type StudyMode = 'flashcards' | 'quiz';

export type DeckScope = 'all' | 'review' | 'bookmarked' | 'new';

export type ActiveTab = 'trainer' | 'topics' | 'reference' | 'variants' | 'progress';

export type VariantSectionKind =
  | 'definition'
  | 'property'
  | 'theorem'
  | 'corollary'
  | 'lemma'
  | 'remark';

export interface VariantSection {
  id: string;
  kind: VariantSectionKind;
  number: string;
  pageRef?: string;
  title: string;
  formulaLatex?: string;
  content: string;
  proof?: string;
}

export interface ExamVariant {
  id: string;
  number: number;
  question: string;
  subject: SubjectId;
  topicId: string;
  chapters: string;
  pages: string;
  summary: string;
  plan: string[];
  sections: VariantSection[];
}

export interface Topic {
  id: string;
  chapter: string;
  subject: SubjectId;
  title: string;
  shortTitle: string;
  pages: string;
  description: string;
}

export interface StudyCard {
  id: string;
  topicId: string;
  subject: SubjectId;
  kind: CardKind;
  number?: string;
  pageRef?: string;
  title: string;
  prompt: string;
  promptLatex?: string;
  answerLatex?: string;
  answerText: string;
  proof?: string;
  conditions?: string;
  hint: string;
  isCustom?: boolean;
}

export interface CardProgress {
  cardId: string;
  attempts: number;
  correct: number;
  incorrect: number;
  streak: number;
  lastResult: 'correct' | 'incorrect' | null;
  lastReviewedAt: number | null;
  bookmarked: boolean;
}

export interface SessionAnswer {
  cardId: string;
  result: 'correct' | 'incorrect';
  selectedOptionCardId?: string;
  timestamp: number;
}

export interface SessionRecord {
  id: string;
  completedAt: number;
  subjectLabel: string;
  mode: StudyMode;
  total: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  bestStreak: number;
}

export interface StoredAppState {
  progress: Record<string, CardProgress>;
  history: SessionRecord[];
  customCards: StudyCard[];
  bestOverallStreak: number;
}

export interface QuizOption {
  cardId: string;
  labelText?: string;
  latex?: string;
  isCorrect: boolean;
}

export interface CustomCardInput {
  topicId: string;
  kind: CardKind;
  title: string;
  prompt: string;
  answerLatex: string;
  answerText: string;
  proof: string;
  hint: string;
  conditions: string;
}
