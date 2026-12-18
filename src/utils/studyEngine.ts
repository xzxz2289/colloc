import type {
  CardKind,
  CardProgress,
  CustomCardInput,
  DeckScope,
  QuizOption,
  SessionAnswer,
  StudyCard,
  SubjectId,
  Topic,
} from '../types/study';

export interface FilterCriteria {
  subject: SubjectId | 'all';
  topicId: string | 'all';
  kind: CardKind | 'all';
  scope: DeckScope;
  query: string;
}

export interface SessionStats {
  totalAnswered: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  currentStreak: number;
  bestStreak: number;
  missedCardIds: string[];
}

export interface OverallStats {
  totalCards: number;
  studiedCards: number;
  masteredCards: number;
  reviewCards: number;
  bookmarkedCards: number;
  totalAttempts: number;
  totalCorrect: number;
  totalIncorrect: number;
  accuracy: number;
}

export interface TopicStat {
  topic: Topic;
  totalCards: number;
  studiedCards: number;
  masteredCards: number;
  reviewCards: number;
  attempts: number;
  correct: number;
  accuracy: number;
  masteryPercent: number;
}

export type CardStatusLabel = 'mastered' | 'review' | 'learning' | 'new';

export function getCardStatus(progress?: CardProgress): CardStatusLabel {
  if (!progress || progress.attempts === 0) return 'new';
  if (progress.lastResult === 'incorrect') return 'review';
  if (progress.correct >= 2 || (progress.correct >= 1 && progress.incorrect === 0)) {
    return 'mastered';
  }
  return 'learning';
}

export function createEmptyProgress(cardId: string): CardProgress {
  return {
    cardId,
    attempts: 0,
    correct: 0,
    incorrect: 0,
    streak: 0,
    lastResult: null,
    lastReviewedAt: null,
    bookmarked: false,
  };
}

export function filterCards(
  cards: StudyCard[],
  progressMap: Record<string, CardProgress>,
  criteria: FilterCriteria
): StudyCard[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  return cards.filter((card) => {
    if (criteria.subject !== 'all' && card.subject !== criteria.subject) return false;
    if (criteria.topicId !== 'all' && card.topicId !== criteria.topicId) return false;
    if (criteria.kind !== 'all' && card.kind !== criteria.kind) return false;

    const prog = progressMap[card.id];
    const status = getCardStatus(prog);

    if (criteria.scope === 'review' && status !== 'review') return false;
    if (criteria.scope === 'bookmarked' && !prog?.bookmarked) return false;
    if (criteria.scope === 'new' && status !== 'new') return false;

    if (normalizedQuery.length > 0) {
      const haystack = [
        card.title,
        card.number ?? '',
        card.pageRef ?? '',
        card.prompt,
        card.answerText,
        card.proof ?? '',
        card.conditions ?? '',
        card.hint,
        card.answerLatex ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }

    return true;
  });
}

export function shuffleCards<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function applyCardAnswer(
  progressMap: Record<string, CardProgress>,
  cardId: string,
  result: 'correct' | 'incorrect',
  timestamp: number = Date.now()
): Record<string, CardProgress> {
  const prev = progressMap[cardId] ?? createEmptyProgress(cardId);
  const next: CardProgress = {
    ...prev,
    attempts: prev.attempts + 1,
    correct: result === 'correct' ? prev.correct + 1 : prev.correct,
    incorrect: result === 'incorrect' ? prev.incorrect + 1 : prev.incorrect,
    streak: result === 'correct' ? prev.streak + 1 : 0,
    lastResult: result,
    lastReviewedAt: timestamp,
  };
  return {
    ...progressMap,
    [cardId]: next,
  };
}

export function toggleCardBookmark(
  progressMap: Record<string, CardProgress>,
  cardId: string
): Record<string, CardProgress> {
  const prev = progressMap[cardId] ?? createEmptyProgress(cardId);
  return {
    ...progressMap,
    [cardId]: {
      ...prev,
      bookmarked: !prev.bookmarked,
    },
  };
}

export function computeSessionStats(answers: SessionAnswer[]): SessionStats {
  let correct = 0;
  let incorrect = 0;
  let currentStreak = 0;
  let bestStreak = 0;
  const latestByCard = new Map<string, 'correct' | 'incorrect'>();

  for (const ans of answers) {
    latestByCard.set(ans.cardId, ans.result);
    if (ans.result === 'correct') {
      correct += 1;
      currentStreak += 1;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
    } else {
      incorrect += 1;
      currentStreak = 0;
    }
  }

  const totalAnswered = answers.length;
  const accuracy = totalAnswered > 0 ? Math.round((correct / totalAnswered) * 100) : 0;
  const missedCardIds = Array.from(latestByCard.entries())
    .filter(([, res]) => res === 'incorrect')
    .map(([cardId]) => cardId);

  return {
    totalAnswered,
    correct,
    incorrect,
    accuracy,
    currentStreak,
    bestStreak,
    missedCardIds,
  };
}

export function computeOverallStats(
  cards: StudyCard[],
  progressMap: Record<string, CardProgress>
): OverallStats {
  let studiedCards = 0;
  let masteredCards = 0;
  let reviewCards = 0;
  let bookmarkedCards = 0;
  let totalAttempts = 0;
  let totalCorrect = 0;
  let totalIncorrect = 0;

  for (const card of cards) {
    const prog = progressMap[card.id];
    const status = getCardStatus(prog);
    if (prog?.bookmarked) bookmarkedCards += 1;
    if (prog && prog.attempts > 0) {
      studiedCards += 1;
      totalAttempts += prog.attempts;
      totalCorrect += prog.correct;
      totalIncorrect += prog.incorrect;
    }
    if (status === 'mastered') masteredCards += 1;
    if (status === 'review') reviewCards += 1;
  }

  const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  return {
    totalCards: cards.length,
    studiedCards,
    masteredCards,
    reviewCards,
    bookmarkedCards,
    totalAttempts,
    totalCorrect,
    totalIncorrect,
    accuracy,
  };
}

export function computeTopicStats(
  topics: Topic[],
  cards: StudyCard[],
  progressMap: Record<string, CardProgress>
): TopicStat[] {
  return topics.map((topic) => {
    const topicCards = cards.filter((c) => c.topicId === topic.id);
    const overall = computeOverallStats(topicCards, progressMap);
    const masteryPercent =
      topicCards.length > 0 ? Math.round((overall.masteredCards / topicCards.length) * 100) : 0;

    return {
      topic,
      totalCards: topicCards.length,
      studiedCards: overall.studiedCards,
      masteredCards: overall.masteredCards,
      reviewCards: overall.reviewCards,
      attempts: overall.totalAttempts,
      correct: overall.totalCorrect,
      accuracy: overall.accuracy,
      masteryPercent,
    };
  });
}

export function generateQuizOptions(
  targetCard: StudyCard,
  allCards: StudyCard[],
  optionCount: number = 4,
  rng: () => number = Math.random
): QuizOption[] {
  const candidates = allCards.filter((c) => c.id !== targetCard.id);

  // Prioritize same topic & same kind, then same subject & kind, then same subject, then rest
  const ranked = [
    ...shuffleCards(
      candidates.filter((c) => c.topicId === targetCard.topicId && c.kind === targetCard.kind),
      rng
    ),
    ...shuffleCards(
      candidates.filter((c) => c.topicId === targetCard.topicId && c.kind !== targetCard.kind),
      rng
    ),
    ...shuffleCards(
      candidates.filter(
        (c) =>
          c.topicId !== targetCard.topicId &&
          c.subject === targetCard.subject &&
          c.kind === targetCard.kind
      ),
      rng
    ),
    ...shuffleCards(
      candidates.filter(
        (c) =>
          c.topicId !== targetCard.topicId &&
          c.subject === targetCard.subject &&
          c.kind !== targetCard.kind
      ),
      rng
    ),
    ...shuffleCards(candidates.filter((c) => c.subject !== targetCard.subject), rng),
  ];

  const seenContent = new Set<string>();
  const targetKey = (targetCard.answerLatex ?? targetCard.answerText).trim();
  seenContent.add(targetKey);

  const selected: StudyCard[] = [targetCard];
  for (const card of ranked) {
    if (selected.length >= optionCount) break;
    const key = (card.answerLatex ?? card.answerText).trim();
    if (!key || seenContent.has(key)) continue;
    seenContent.add(key);
    selected.push(card);
  }

  return shuffleCards(selected, rng).map((card) => ({
    cardId: card.id,
    latex: card.answerLatex,
    labelText: card.answerLatex ? undefined : card.answerText,
    isCorrect: card.id === targetCard.id,
  }));
}

export interface ValidationErrors {
  title?: string;
  prompt?: string;
  answer?: string;
}

export function validateCustomCard(input: CustomCardInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.title.trim()) {
    errors.title = 'Укажите название формулы или определения.';
  }
  if (!input.prompt.trim()) {
    errors.prompt = 'Сформулируйте вопрос для карточки.';
  }
  if (!input.answerLatex.trim() && !input.answerText.trim()) {
    errors.answer = 'Добавьте формулу (LaTeX) или текстовое пояснение ответа.';
  }
  return errors;
}

export function formatShortDate(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getAccuracyTone(accuracy: number, hasAttempts: boolean): string {
  if (!hasAttempts) return 'text-[#6B7280]';
  if (accuracy >= 80) return 'text-[#047857]';
  if (accuracy >= 50) return 'text-[#B45309]';
  return 'text-[#B91C1C]';
}
