import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Lightbulb,
  RotateCcw,
  Shuffle,
  Undo2,
  X,
} from 'lucide-react';
import type {
  CardKind,
  CardProgress,
  DeckScope,
  SessionAnswer,
  StudyCard,
  StudyMode,
  SubjectId,
  Topic,
} from '../types/study';
import { KIND_LABELS, SUBJECT_LABELS, TOPIC_BY_ID } from '../data/curriculum';
import {
  computeSessionStats,
  generateQuizOptions,
  getAccuracyTone,
  getCardStatus,
} from '../utils/studyEngine';
import { MathFormula } from './MathText';
import { RichMathText } from './RichMathText';

const CHAPTER_IDS: SubjectId[] = ['ch5', 'ch6', 'ch7', 'ch8', 'ch9'];
const CARD_KINDS: CardKind[] = ['theorem', 'corollary', 'lemma', 'definition', 'property'];

interface TrainerViewProps {
  allCards: StudyCard[];
  deckCards: StudyCard[];
  topics: Topic[];
  progressMap: Record<string, CardProgress>;
  subjectFilter: SubjectId | 'all';
  topicFilter: string | 'all';
  kindFilter: CardKind | 'all';
  scopeFilter: DeckScope;
  mode: StudyMode;
  currentIndex: number;
  sessionAnswers: SessionAnswer[];
  sessionFinished: boolean;
  onChangeSubject: (subject: SubjectId | 'all') => void;
  onChangeTopic: (topicId: string | 'all') => void;
  onChangeKind: (kind: CardKind | 'all') => void;
  onChangeScope: (scope: DeckScope) => void;
  onChangeMode: (mode: StudyMode) => void;
  onShuffle: () => void;
  onResetSession: () => void;
  onAnswer: (cardId: string, result: 'correct' | 'incorrect', selectedOptionCardId?: string) => void;
  onNextCard: () => void;
  onUndo: () => void;
  onToggleBookmark: (cardId: string) => void;
  onRetryMissed: (missedIds: string[]) => void;
  onOpenTopics: () => void;
}

export function TrainerView({
  allCards,
  deckCards,
  topics,
  progressMap,
  subjectFilter,
  topicFilter,
  kindFilter,
  scopeFilter,
  mode,
  currentIndex,
  sessionAnswers,
  sessionFinished,
  onChangeSubject,
  onChangeTopic,
  onChangeKind,
  onChangeScope,
  onChangeMode,
  onShuffle,
  onResetSession,
  onAnswer,
  onNextCard,
  onUndo,
  onToggleBookmark,
  onRetryMissed,
  onOpenTopics,
}: TrainerViewProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showProof, setShowProof] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  const currentCard = deckCards[currentIndex];
  const stats = useMemo(() => computeSessionStats(sessionAnswers), [sessionAnswers]);

  const availableTopics = useMemo(
    () => (subjectFilter === 'all' ? topics : topics.filter((t) => t.subject === subjectFilter)),
    [subjectFilter, topics]
  );

  // Reset card visual state when moving to a new card or switching mode
  useEffect(() => {
    setIsFlipped(false);
    setShowHint(false);
    setShowProof(false);
    setSelectedOptionId(null);
  }, [currentCard?.id, currentIndex, mode, sessionFinished]);

  const quizOptions = useMemo(() => {
    if (mode !== 'quiz' || !currentCard) return [];
    let seed = currentIndex * 9301 + 49297;
    for (let i = 0; i < currentCard.id.length; i += 1) {
      seed = (seed * 31 + currentCard.id.charCodeAt(i)) % 233280;
    }
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    return generateQuizOptions(currentCard, allCards, 4, rng);
  }, [mode, currentCard, allCards, currentIndex]);

  const selectedOption = quizOptions.find((o) => o.cardId === selectedOptionId);
  const isQuizAnswered = selectedOptionId !== null;

  const handleGradeFlashcard = (result: 'correct' | 'incorrect') => {
    if (!currentCard) return;
    onAnswer(currentCard.id, result);
  };

  const handleSelectQuizOption = (optionCardId: string, isCorrect: boolean) => {
    if (!currentCard || isQuizAnswered) return;
    setSelectedOptionId(optionCardId);
    onAnswer(currentCard.id, isCorrect ? 'correct' : 'incorrect', optionCardId);
  };

  const handleFlipToFront = () => {
    setShowProof(false);
    setIsFlipped(false);
  };

  // Keyboard shortcuts for fast colloquial drilling
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!currentCard || sessionFinished) return;

      const lower = event.key.toLowerCase();
      if (lower === 'h' || lower === 'р') {
        setShowHint((prev) => !prev);
        return;
      }

      if ((lower === 'd' || lower === 'в') && currentCard.proof) {
        if ((mode === 'flashcards' && isFlipped) || (mode === 'quiz' && isQuizAnswered)) {
          event.preventDefault();
          setShowProof((prev) => !prev);
          return;
        }
      }

      if (mode === 'flashcards') {
        if (event.code === 'Space') {
          event.preventDefault();
          if (isFlipped) {
            handleFlipToFront();
          } else {
            setIsFlipped(true);
          }
        } else if (isFlipped && (event.key === '1' || event.key === 'ArrowLeft')) {
          event.preventDefault();
          handleGradeFlashcard('incorrect');
        } else if (isFlipped && (event.key === '2' || event.key === 'ArrowRight')) {
          event.preventDefault();
          handleGradeFlashcard('correct');
        }
      } else if (mode === 'quiz') {
        if (isQuizAnswered && (event.key === 'Enter' || event.code === 'Space')) {
          event.preventDefault();
          onNextCard();
        } else if (!isQuizAnswered && ['1', '2', '3', '4'].includes(event.key)) {
          const idx = Number(event.key) - 1;
          const opt = quizOptions[idx];
          if (opt) {
            event.preventDefault();
            handleSelectQuizOption(opt.cardId, opt.isCorrect);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressRatio =
    deckCards.length > 0
      ? Math.min(100, Math.round((stats.totalAnswered / deckCards.length) * 100))
      : 0;

  const currentProgress = currentCard ? progressMap[currentCard.id] : undefined;
  const currentStatus = getCardStatus(currentProgress);
  const currentTopic = currentCard ? TOPIC_BY_ID[currentCard.topicId] : undefined;

  const statusLabel =
    currentStatus === 'mastered'
      ? 'Освоено'
      : currentStatus === 'review'
      ? 'К повторению'
      : currentStatus === 'learning'
      ? 'В процессе'
      : 'Новая';

  const hasFilters =
    subjectFilter !== 'all' ||
    topicFilter !== 'all' ||
    kindFilter !== 'all' ||
    scopeFilter !== 'all';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Compact Intro + Session Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141923]">
            Подготовка к коллоквиуму
          </h1>
          <p className="text-sm sm:text-[15px] text-[#5A6475]">
            Главы 5–9 учебника (стр. 103–192): все теоремы, следствия, леммы и определения с доказательствами.
          </p>
        </div>

        {/* Mode Segmented Control */}
        <div
          className="inline-flex items-center gap-1 p-1 bg-[#EAECEF] rounded-lg self-start lg:self-auto"
          role="group"
          aria-label="Режим тренировки"
        >
          <button
            type="button"
            onClick={() => onChangeMode('flashcards')}
            aria-pressed={mode === 'flashcards'}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'flashcards'
                ? 'bg-white text-[#141923] shadow-sm'
                : 'text-[#5A6475] hover:text-[#141923]'
            }`}
          >
            Карточки
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('quiz')}
            aria-pressed={mode === 'quiz'}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'quiz'
                ? 'bg-white text-[#141923] shadow-sm'
                : 'text-[#5A6475] hover:text-[#141923]'
            }`}
          >
            Викторина
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Chapter dropdown / quick selector */}
          <label className="sr-only" htmlFor="subject-filter">
            Выбор главы
          </label>
          <select
            id="subject-filter"
            value={subjectFilter}
            onChange={(e) => onChangeSubject(e.target.value as SubjectId | 'all')}
            className="h-9 px-2.5 text-xs sm:text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923] cursor-pointer focus:border-[#1D4ED8]"
          >
            <option value="all">Все главы (5–9)</option>
            {CHAPTER_IDS.map((ch) => (
              <option key={ch} value={ch}>
                {SUBJECT_LABELS[ch]}
              </option>
            ))}
          </select>

          {/* Topic dropdown */}
          <label className="sr-only" htmlFor="topic-filter">
            Выбор темы
          </label>
          <select
            id="topic-filter"
            value={topicFilter}
            onChange={(e) => onChangeTopic(e.target.value)}
            className="h-9 px-2.5 text-xs sm:text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923] max-w-[215px] cursor-pointer focus:border-[#1D4ED8]"
          >
            <option value="all">Все темы ({availableTopics.length})</option>
            {availableTopics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                § {topic.chapter} · {topic.shortTitle}
              </option>
            ))}
          </select>

          {/* Kind dropdown */}
          <label className="sr-only" htmlFor="kind-filter">
            Тип утверждения
          </label>
          <select
            id="kind-filter"
            value={kindFilter}
            onChange={(e) => onChangeKind(e.target.value as CardKind | 'all')}
            className="h-9 px-2.5 text-xs sm:text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923] max-w-[165px] cursor-pointer focus:border-[#1D4ED8]"
          >
            <option value="all">Все типы</option>
            {CARD_KINDS.map((k) => (
              <option key={k} value={k}>
                {k === 'theorem'
                  ? 'Теоремы'
                  : k === 'corollary'
                  ? 'Следствия'
                  : k === 'lemma'
                  ? 'Леммы'
                  : k === 'definition'
                  ? 'Определения'
                  : 'Свойства'}
              </option>
            ))}
          </select>

          {/* Scope dropdown */}
          <label className="sr-only" htmlFor="scope-filter">
            Подборка карточек
          </label>
          <select
            id="scope-filter"
            value={scopeFilter}
            onChange={(e) => onChangeScope(e.target.value as DeckScope)}
            className="h-9 px-2.5 text-xs sm:text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923] max-w-[190px] cursor-pointer focus:border-[#1D4ED8]"
          >
            <option value="all">Вся подборка</option>
            <option value="review">Ошибки / к повтору</option>
            <option value="new">Только новые</option>
            <option value="bookmarked">Избранное</option>
          </select>
        </div>

        {/* Deck actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onShuffle}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#D8DDE6] hover:bg-[#F3F4F6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            Перемешать
          </button>
          <button
            type="button"
            onClick={onResetSession}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#D8DDE6] hover:bg-[#F3F4F6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Сначала
          </button>
        </div>
      </div>

      {/* Unboxed Live Scoreboard */}
      <div className="space-y-2.5 pt-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-sm">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <span className="text-[#5A6475]">
              Верно:{' '}
              <strong className="font-mono font-medium tabular-nums text-[#047857]" data-testid="session-correct">
                {stats.correct}
              </strong>
            </span>
            <span className="text-[#5A6475]">
              Повторить:{' '}
              <strong className="font-mono font-medium tabular-nums text-[#B45309]" data-testid="session-incorrect">
                {stats.incorrect}
              </strong>
            </span>
            <span className="text-[#5A6475]">
              Точность:{' '}
              <strong
                className={`font-mono font-medium tabular-nums ${getAccuracyTone(
                  stats.accuracy,
                  stats.totalAnswered > 0
                )}`}
                data-testid="session-accuracy"
              >
                {stats.totalAnswered > 0 ? `${stats.accuracy}%` : '—'}
              </strong>
            </span>
            <span className="text-[#5A6475]">
              Серия:{' '}
              <strong className="font-mono font-medium tabular-nums text-[#141923]">
                {stats.currentStreak}
              </strong>
            </span>
          </div>

          <div className="text-xs sm:text-sm font-mono tabular-nums text-[#5A6475]">
            {deckCards.length > 0 && !sessionFinished
              ? `Карточка ${Math.min(currentIndex + 1, deckCards.length)} из ${deckCards.length}`
              : sessionFinished
              ? `Завершено: ${deckCards.length} из ${deckCards.length}`
              : '0 карточек'}
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-[#1D4ED8] transition-all duration-300 ease-out"
            style={{ width: `${sessionFinished ? 100 : progressRatio}%` }}
          />
        </div>
      </div>

      {/* Main Stage */}
      {deckCards.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-[#141923]">
            В выбранной подборке пока нет карточек
          </h2>
          <p className="text-sm text-[#5A6475] max-w-md mx-auto">
            {scopeFilter === 'review'
              ? 'Отлично — карточек со статусом «Повторить» сейчас нет. Переключитесь на всю подборку.'
              : scopeFilter === 'bookmarked'
              ? 'Вы ещё не добавили ни одной карточки в избранное. Отмечайте сложные теоремы закладкой во время занятия.'
              : 'Попробуйте сбросить фильтры, чтобы увидеть все карточки из глав 5–9 учебника.'}
          </p>
          {hasFilters && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  onChangeSubject('all');
                  onChangeTopic('all');
                  onChangeKind('all');
                  onChangeScope('all');
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                Показать все карточки
              </button>
            </div>
          )}
        </div>
      ) : sessionFinished ? (
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-10 space-y-7">
          <div className="space-y-2 text-center max-w-lg mx-auto">
            <p className="text-xs font-medium text-[#1D4ED8]">
              Сессия завершена · {mode === 'flashcards' ? 'Самопроверка' : 'Викторина'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#141923]">
              Результат: {stats.correct} из {stats.totalAnswered} верно
            </h2>
            <p className="text-sm text-[#5A6475]">
              {stats.accuracy >= 85
                ? 'Уверенное владение материалом. Можно переходить к следующей главе.'
                : stats.accuracy >= 60
                ? 'Хорошая база. Пройдитесь ещё раз по отмеченным утверждениям и их доказательствам.'
                : 'Стоит повторить формулировки и доказательства, особенно из списка ошибок ниже.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-[#E2E6EC] text-center">
            <div>
              <div className="text-xs text-[#6B7280]">Точность</div>
              <div
                className={`mt-1 font-mono text-2xl font-medium tabular-nums ${getAccuracyTone(
                  stats.accuracy,
                  true
                )}`}
              >
                {stats.accuracy}%
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280]">Правильных</div>
              <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#047857]">
                {stats.correct}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280]">На повтор</div>
              <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#B45309]">
                {stats.missedCardIds.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280]">Лучшая серия</div>
              <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#141923]">
                {stats.bestStreak}
              </div>
            </div>
          </div>

          {stats.missedCardIds.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#141923]">
                Карточки для повторения ({stats.missedCardIds.length})
              </h3>
              <ul className="divide-y divide-[#ECEFF3] border-y border-[#ECEFF3]">
                {stats.missedCardIds.map((id) => {
                  const card = allCards.find((c) => c.id === id);
                  if (!card) return null;
                  return (
                    <li
                      key={id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <span className="font-medium text-[#141923]">{card.title}</span>
                        <span className="ml-2 text-xs text-[#6B7280]">
                          {SUBJECT_LABELS[card.subject]} · {card.number ?? KIND_LABELS[card.kind]}
                        </span>
                      </div>
                      {card.answerLatex && (
                        <div className="text-sm text-[#374151] overflow-x-auto max-w-full">
                          <MathFormula latex={card.answerLatex} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {stats.missedCardIds.length > 0 && (
              <button
                type="button"
                onClick={() => onRetryMissed(stats.missedCardIds)}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                Повторить ошибки ({stats.missedCardIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={onResetSession}
              className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                stats.missedCardIds.length === 0
                  ? 'text-white bg-[#1D4ED8] hover:bg-[#1E40AF]'
                  : 'text-[#141923] bg-white border border-[#D8DDE6] hover:bg-[#F3F4F6]'
              }`}
            >
              Пройти заново
            </button>
            <button
              type="button"
              onClick={onOpenTopics}
              className="px-5 py-2.5 text-sm font-medium text-[#374151] hover:text-[#141923] transition-colors cursor-pointer"
            >
              Выбрать другую тему
            </button>
          </div>
        </div>
      ) : mode === 'flashcards' && currentCard ? (
        /* ——— FLASHCARD SELF-CHECK STAGE ——— */
        <div className="space-y-4">
          <div className="card-scene" key={currentCard.id}>
            <div className={`card-flipper ${isFlipped ? 'is-flipped' : ''}`}>
              {/* FRONT FACE */}
              <div
                aria-hidden={isFlipped}
                className="card-face card-face-front bg-white border border-[#DDE2EA] rounded-xl p-6 sm:p-10 min-h-[380px] flex flex-col justify-between shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
              >
                {/* Clean unboxed metadata row */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
                    <span className="font-medium text-[#1D4ED8]">
                      {SUBJECT_LABELS[currentCard.subject]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentTopic?.shortTitle ?? 'Раздел'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{KIND_LABELS[currentCard.kind]}</span>
                    {currentCard.number && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#374151]">{currentCard.number}</span>
                      </>
                    )}
                    {currentCard.pageRef && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{currentCard.pageRef}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{statusLabel}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(currentCard.id)}
                    aria-label={
                      currentProgress?.bookmarked
                        ? 'Убрать из избранного'
                        : 'Добавить в избранное'
                    }
                    aria-pressed={Boolean(currentProgress?.bookmarked)}
                    className={`p-2 -m-2 rounded-lg transition-colors cursor-pointer ${
                      currentProgress?.bookmarked
                        ? 'text-[#1D4ED8]'
                        : 'text-[#94A3B8] hover:text-[#475569]'
                    }`}
                  >
                    <Bookmark
                      className="w-4.5 h-4.5"
                      fill={currentProgress?.bookmarked ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                {/* Front Prompt Body */}
                <div className="my-6 space-y-4 w-full max-w-3xl">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#141923]">
                    {currentCard.title}
                  </h2>
                  <RichMathText
                    text={currentCard.prompt}
                    className="text-base sm:text-lg text-[#374151]"
                  />
                  {currentCard.promptLatex && (
                    <div className="py-3 px-4 rounded-lg bg-[#F8FAFC] border border-[#E6EAF0] text-[#141923] overflow-x-auto">
                      <MathFormula latex={currentCard.promptLatex} displayMode />
                    </div>
                  )}
                  {showHint && (
                    <div className="text-sm text-[#475569] bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg px-4 py-2.5 text-left">
                      <span className="font-medium text-[#141923]">Подсказка: </span>
                      <RichMathText text={currentCard.hint} className="inline-block text-sm text-[#475569]" />
                    </div>
                  )}
                </div>

                {/* Front Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#ECEFF3]">
                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#5A6475] hover:text-[#141923] transition-colors cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4" aria-hidden="true" />
                    {showHint ? 'Скрыть подсказку' : 'Показать подсказку'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.98] rounded-lg transition-all cursor-pointer"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    Показать ответ
                  </button>
                </div>
              </div>

              {/* BACK FACE */}
              <div
                aria-hidden={!isFlipped}
                className="card-face card-face-back bg-white border border-[#C7D2FE] rounded-xl p-6 sm:p-10 min-h-[380px] flex flex-col justify-between shadow-[0_2px_12px_rgba(29,78,216,0.06)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
                    <span className="font-medium text-[#1D4ED8]">Ответ</span>
                    <span aria-hidden="true">·</span>
                    <span>{currentCard.number ?? KIND_LABELS[currentCard.kind]}</span>
                    {currentCard.pageRef && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{currentCard.pageRef}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="text-[#374151]">{currentCard.title}</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleFlipToFront}
                    className="text-xs font-medium text-[#5A6475] hover:text-[#141923] transition-colors shrink-0 cursor-pointer"
                  >
                    Вернуться к вопросу
                  </button>
                </div>

                {/* Answer Body */}
                <div className="my-5 space-y-4">
                  {currentCard.answerLatex && (
                    <div className="py-4 px-4 rounded-lg bg-[#F5F8FF] border border-[#DBEAFE] text-[#0F172A] text-base sm:text-lg overflow-x-auto">
                      <MathFormula latex={currentCard.answerLatex} displayMode />
                    </div>
                  )}

                  <RichMathText
                    text={currentCard.answerText}
                    className="text-sm sm:text-[15px] text-[#1F2937]"
                  />

                  {currentCard.conditions && (
                    <div className="text-xs sm:text-sm text-[#4B5565] pt-1">
                      <span className="font-medium text-[#141923]">Замечание / условие: </span>
                      <RichMathText text={currentCard.conditions} className="mt-0.5 text-xs sm:text-sm text-[#4B5565]" />
                    </div>
                  )}

                  {currentCard.proof && (
                    <div className="pt-3 border-t border-[#ECEFF3] space-y-3">
                      <button
                        type="button"
                        onClick={() => setShowProof((prev) => !prev)}
                        aria-expanded={showProof}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] transition-colors cursor-pointer"
                      >
                        {showProof ? (
                          <ChevronUp className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-4 h-4" aria-hidden="true" />
                        )}
                        {showProof ? 'Скрыть доказательство' : 'Показать доказательство'}
                      </button>

                      {isFlipped && showProof && (
                        <div className="bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg p-4 sm:p-5 text-sm text-[#1F2937]">
                          <RichMathText text={currentCard.proof} />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Self-check Grading Controls */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#ECEFF3]">
                  <span className="text-xs text-[#6B7280] hidden sm:inline">
                    Оцените свой ответ:
                  </span>
                  <div className="grid grid-cols-2 gap-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => handleGradeFlashcard('incorrect')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#92400E] bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B]/40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Повторить
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGradeFlashcard('correct')}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-[#065F46] bg-[#D1FAE5] hover:bg-[#A7F3D0] border border-[#10B981]/40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Знаю (верно)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Below-card controls & keyboard legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B7280]">
            <p className="hidden sm:block">
              Клавиши: <kbd className="font-mono px-1.5 py-0.5 bg-white border border-[#D8DDE6] rounded">Пробел</kbd> ответ ·{' '}
              <kbd className="font-mono px-1.5 py-0.5 bg-white border border-[#D8DDE6] rounded">1</kbd> повторить ·{' '}
              <kbd className="font-mono px-1.5 py-0.5 bg-white border border-[#D8DDE6] rounded">2</kbd> верно ·{' '}
              <kbd className="font-mono px-1.5 py-0.5 bg-white border border-[#D8DDE6] rounded">D</kbd> доказательство ·{' '}
              <kbd className="font-mono px-1.5 py-0.5 bg-white border border-[#D8DDE6] rounded">H</kbd> подсказка
            </p>
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onUndo}
                disabled={sessionAnswers.length === 0}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5565] hover:text-[#141923] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                Отменить последний ответ
              </button>
            </div>
          </div>
        </div>
      ) : currentCard ? (
        /* ——— QUIZ MODE STAGE ——— */
        <div className="bg-white border border-[#DDE2EA] rounded-xl p-6 sm:p-10 space-y-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
              <span className="font-medium text-[#1D4ED8]">
                {SUBJECT_LABELS[currentCard.subject]}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentTopic?.shortTitle}</span>
              <span aria-hidden="true">·</span>
              <span>{currentCard.number ?? KIND_LABELS[currentCard.kind]}</span>
              {currentCard.pageRef && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{currentCard.pageRef}</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onToggleBookmark(currentCard.id)}
              aria-label={
                currentProgress?.bookmarked ? 'Убрать из избранного' : 'Добавить в избранное'
              }
              className={`p-2 -m-2 rounded-lg transition-colors cursor-pointer ${
                currentProgress?.bookmarked
                  ? 'text-[#1D4ED8]'
                  : 'text-[#94A3B8] hover:text-[#475569]'
              }`}
            >
              <Bookmark
                className="w-4.5 h-4.5"
                fill={currentProgress?.bookmarked ? 'currentColor' : 'none'}
              />
            </button>
          </div>

          <div className="space-y-3 max-w-3xl">
            <h2 className="text-xl sm:text-2xl font-bold text-[#141923]">
              {currentCard.title}
            </h2>
            <RichMathText
              text={currentCard.prompt}
              className="text-base text-[#374151]"
            />
            {currentCard.promptLatex && (
              <div className="mt-2 py-2.5 px-4 rounded-lg bg-[#F8FAFC] border border-[#E6EAF0] overflow-x-auto">
                <MathFormula latex={currentCard.promptLatex} displayMode />
              </div>
            )}
          </div>

          {/* 4 Quiz Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" role="group" aria-label="Варианты ответа">
            {quizOptions.map((option, idx) => {
              const isSelected = option.cardId === selectedOptionId;
              let optionStyle =
                'bg-[#F9FAFB] border-[#DDE2EA] text-[#141923] hover:border-[#1D4ED8] hover:bg-[#F5F8FF]';

              if (isQuizAnswered) {
                if (option.isCorrect) {
                  optionStyle = 'bg-[#ECFDF5] border-[#059669] text-[#065F46]';
                } else if (isSelected && !option.isCorrect) {
                  optionStyle = 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
                } else {
                  optionStyle = 'bg-[#F9FAFB] border-[#E5E7EB] text-[#6B7280] opacity-70';
                }
              }

              return (
                <button
                  key={option.cardId}
                  type="button"
                  disabled={isQuizAnswered}
                  onClick={() => handleSelectQuizOption(option.cardId, option.isCorrect)}
                  className={`relative text-left p-4 rounded-xl border transition-all min-h-[78px] flex items-center gap-3 cursor-pointer disabled:cursor-default ${optionStyle}`}
                >
                  <span className="font-mono text-xs text-[#6B7280] shrink-0">
                    {idx + 1}.
                  </span>
                  <div className="flex-1 overflow-x-auto text-sm leading-snug">
                    {option.latex ? (
                      <MathFormula latex={option.latex} />
                    ) : (
                      <RichMathText text={option.labelText ?? ''} />
                    )}
                  </div>
                  {isQuizAnswered && option.isCorrect && (
                    <Check className="w-4 h-4 text-[#059669] shrink-0" aria-label="Правильный ответ" />
                  )}
                  {isQuizAnswered && isSelected && !option.isCorrect && (
                    <X className="w-4 h-4 text-[#DC2626] shrink-0" aria-label="Выбран неверный ответ" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant feedback */}
          {isQuizAnswered ? (
            <div className="pt-4 border-t border-[#ECEFF3] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <p
                    className={`text-sm font-semibold flex items-center gap-1.5 ${
                      selectedOption?.isCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {selectedOption?.isCorrect ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        Верно
                      </>
                    ) : (
                      <>
                        <X className="w-4 h-4" aria-hidden="true" />
                        Неверно — карточка добавлена к повторению
                      </>
                    )}
                  </p>
                  <RichMathText text={currentCard.answerText} className="text-sm text-[#4B5565]" />
                  {currentCard.proof && (
                    <button
                      type="button"
                      onClick={() => setShowProof((prev) => !prev)}
                      aria-expanded={showProof}
                      className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      {showProof ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {showProof ? 'Скрыть доказательство' : 'Показать доказательство'}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onNextCard}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
                >
                  {currentIndex + 1 >= deckCards.length ? 'Показать результат' : 'Далее'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {showProof && currentCard.proof && (
                <div className="bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg p-4 sm:p-5 text-sm text-[#1F2937]">
                  <RichMathText text={currentCard.proof} />
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between pt-2 text-xs text-[#6B7280]">
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="inline-flex items-center gap-1.5 font-medium text-[#5A6475] hover:text-[#141923] cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                {showHint ? currentCard.hint : 'Нужна подсказка?'}
              </button>
              <span className="hidden sm:inline">Нажмите 1–4 для быстрого выбора</span>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
