import { useCallback, useEffect, useMemo, useState } from 'react';
import { KIND_LABELS, SEED_CARDS, SUBJECT_LABELS, TOPICS, TOPIC_BY_ID } from './data/curriculum';
import type {
  ActiveTab,
  CardKind,
  DeckScope,
  SessionAnswer,
  SessionRecord,
  StoredAppState,
  StudyCard,
  StudyMode,
  SubjectId,
} from './types/study';
import {
  applyCardAnswer,
  computeSessionStats,
  filterCards,
  shuffleCards,
  toggleCardBookmark,
} from './utils/studyEngine';
import { loadAppState, saveAppState } from './utils/storage';
import { TopBar } from './components/TopBar';
import { TrainerView } from './components/TrainerView';
import { TopicsView } from './components/TopicsView';
import { ReferenceView } from './components/ReferenceView';
import { VariantsView } from './components/VariantsView';
import { ProgressView } from './components/ProgressView';

export default function App() {
  const [stored, setStored] = useState<StoredAppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('trainer');

  // Deck configuration
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<string | 'all'>('all');
  const [kindFilter, setKindFilter] = useState<CardKind | 'all'>('all');
  const [scopeFilter, setScopeFilter] = useState<DeckScope>('all');
  const [mode, setMode] = useState<StudyMode>('flashcards');

  // Ordered card IDs for current session
  const [deckIds, setDeckIds] = useState<string[]>(() => SEED_CARDS.map((c) => c.id));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionAnswers, setSessionAnswers] = useState<SessionAnswer[]>([]);
  const [undoSnapshots, setUndoSnapshots] = useState<Array<{ cardId: string; prev?: StoredAppState['progress'][string] }>>([]);
  const [sessionFinished, setSessionFinished] = useState(false);

  const navigateToTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const allCards = useMemo(
    () => [...stored.customCards, ...SEED_CARDS],
    [stored.customCards]
  );

  const cardById = useMemo(
    () => Object.fromEntries(allCards.map((c) => [c.id, c])),
    [allCards]
  );

  // Persist state whenever progress, history, custom cards, or best streak updates
  useEffect(() => {
    saveAppState(stored);
  }, [stored]);

  const rebuildDeck = useCallback(
    (
      nextSubject: SubjectId | 'all',
      nextTopic: string | 'all',
      nextKind: CardKind | 'all',
      nextScope: DeckScope,
      options?: { shuffle?: boolean; cardsSource?: StudyCard[]; progressSource?: StoredAppState['progress'] }
    ) => {
      const sourceCards = options?.cardsSource ?? allCards;
      const sourceProgress = options?.progressSource ?? stored.progress;
      const matching = filterCards(sourceCards, sourceProgress, {
        subject: nextSubject,
        topicId: nextTopic,
        kind: nextKind,
        scope: nextScope,
        query: '',
      });
      const ordered = options?.shuffle ? shuffleCards(matching) : matching;
      setDeckIds(ordered.map((c) => c.id));
      setCurrentIndex(0);
      setSessionAnswers([]);
      setUndoSnapshots([]);
      setSessionFinished(false);
    },
    [allCards, stored.progress]
  );

  // Initial sync if custom cards were restored from localStorage
  useEffect(() => {
    if (stored.customCards.length > 0) {
      rebuildDeck(subjectFilter, topicFilter, kindFilter, scopeFilter);
    }
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deckCards = useMemo(
    () => deckIds.map((id) => cardById[id]).filter((c): c is StudyCard => Boolean(c)),
    [deckIds, cardById]
  );

  const currentScopeLabel = useMemo(() => {
    const kindSuffix = kindFilter !== 'all' ? ` · ${KIND_LABELS[kindFilter]}` : '';
    if (topicFilter !== 'all' && TOPIC_BY_ID[topicFilter]) {
      return `${TOPIC_BY_ID[topicFilter].shortTitle}${kindSuffix}`;
    }
    if (scopeFilter === 'review') return `Работа над ошибками${kindSuffix}`;
    if (scopeFilter === 'bookmarked') return `Избранные карточки${kindSuffix}`;
    if (subjectFilter !== 'all') return `${SUBJECT_LABELS[subjectFilter]}${kindSuffix}`;
    return `Главы 5–9 учебника${kindSuffix}`;
  }, [topicFilter, scopeFilter, subjectFilter, kindFilter]);

  const recordSessionCompletion = useCallback(
    (answers: SessionAnswer[], sessionMode: StudyMode) => {
      if (answers.length === 0) return;
      const stats = computeSessionStats(answers);
      const record: SessionRecord = {
        id: `sess-${Date.now()}`,
        completedAt: Date.now(),
        subjectLabel: currentScopeLabel,
        mode: sessionMode,
        total: stats.totalAnswered,
        correct: stats.correct,
        incorrect: stats.incorrect,
        accuracy: stats.accuracy,
        bestStreak: stats.bestStreak,
      };
      setStored((prev) => ({
        ...prev,
        history: [record, ...prev.history].slice(0, 30),
        bestOverallStreak: Math.max(prev.bestOverallStreak, stats.bestStreak),
      }));
    },
    [currentScopeLabel]
  );

  const handleAnswer = (
    cardId: string,
    result: 'correct' | 'incorrect',
    selectedOptionCardId?: string
  ) => {
    const newAnswer: SessionAnswer = {
      cardId,
      result,
      selectedOptionCardId,
      timestamp: Date.now(),
    };
    const nextAnswers = [...sessionAnswers, newAnswer];
    const nextSessionStats = computeSessionStats(nextAnswers);
    const prevCardProgress = stored.progress[cardId];

    setUndoSnapshots((prev) => [...prev, { cardId, prev: prevCardProgress }]);
    setSessionAnswers(nextAnswers);
    setStored((prev) => ({
      ...prev,
      progress: applyCardAnswer(prev.progress, cardId, result, newAnswer.timestamp),
      bestOverallStreak: Math.max(prev.bestOverallStreak, nextSessionStats.bestStreak),
    }));

    // In flashcards mode, advance immediately after self-grading
    if (mode === 'flashcards') {
      if (currentIndex + 1 >= deckCards.length) {
        setSessionFinished(true);
        recordSessionCompletion(nextAnswers, mode);
      } else {
        setCurrentIndex((idx) => Math.min(Math.max(0, deckCards.length - 1), idx + 1));
      }
    }
  };

  const handleNextQuizCard = () => {
    if (currentIndex + 1 >= deckCards.length) {
      setSessionFinished(true);
      recordSessionCompletion(sessionAnswers, mode);
    } else {
      setCurrentIndex((idx) => Math.min(Math.max(0, deckCards.length - 1), idx + 1));
    }
  };

  const handleUndo = () => {
    if (sessionAnswers.length === 0) return;
    const prevAnswers = sessionAnswers.slice(0, -1);
    const lastSnapshot = undoSnapshots[undoSnapshots.length - 1];
    setUndoSnapshots((prev) => prev.slice(0, -1));
    setSessionAnswers(prevAnswers);
    setSessionFinished(false);
    setCurrentIndex((idx) => Math.max(0, idx - 1));
    if (lastSnapshot) {
      setStored((prev) => {
        const nextProgress = { ...prev.progress };
        if (lastSnapshot.prev) {
          nextProgress[lastSnapshot.cardId] = lastSnapshot.prev;
        } else {
          delete nextProgress[lastSnapshot.cardId];
        }
        return { ...prev, progress: nextProgress };
      });
    }
  };

  const handleChangeSubject = (nextSubject: SubjectId | 'all') => {
    setSubjectFilter(nextSubject);
    setTopicFilter('all');
    rebuildDeck(nextSubject, 'all', kindFilter, scopeFilter);
  };

  const handleChangeTopic = (nextTopic: string | 'all') => {
    setTopicFilter(nextTopic);
    if (nextTopic !== 'all' && TOPIC_BY_ID[nextTopic]) {
      const topicSubject = TOPIC_BY_ID[nextTopic].subject;
      setSubjectFilter(topicSubject);
      rebuildDeck(topicSubject, nextTopic, kindFilter, scopeFilter);
    } else {
      rebuildDeck(subjectFilter, 'all', kindFilter, scopeFilter);
    }
  };

  const handleChangeKind = (nextKind: CardKind | 'all') => {
    setKindFilter(nextKind);
    rebuildDeck(subjectFilter, topicFilter, nextKind, scopeFilter);
  };

  const handleChangeScope = (nextScope: DeckScope) => {
    setScopeFilter(nextScope);
    rebuildDeck(subjectFilter, topicFilter, kindFilter, nextScope);
  };

  const handleChangeMode = (nextMode: StudyMode) => {
    setMode(nextMode);
    setCurrentIndex(0);
    setSessionAnswers([]);
    setUndoSnapshots([]);
    setSessionFinished(false);
  };

  const handleShuffle = () => {
    setDeckIds((prev) => shuffleCards(prev));
    setCurrentIndex(0);
    setSessionAnswers([]);
    setUndoSnapshots([]);
    setSessionFinished(false);
  };

  const handleResetSession = () => {
    setCurrentIndex(0);
    setSessionAnswers([]);
    setUndoSnapshots([]);
    setSessionFinished(false);
  };

  const handleRetryMissed = (missedIds: string[]) => {
    setDeckIds(missedIds);
    setCurrentIndex(0);
    setSessionAnswers([]);
    setUndoSnapshots([]);
    setSessionFinished(false);
  };

  const handleToggleBookmark = (cardId: string) => {
    setStored((prev) => ({
      ...prev,
      progress: toggleCardBookmark(prev.progress, cardId),
    }));
  };

  const handleAddCustomCard = (newCard: StudyCard) => {
    const nextCustom = [newCard, ...stored.customCards];
    const nextAll = [...nextCustom, ...SEED_CARDS];
    setStored((prev) => ({
      ...prev,
      customCards: nextCustom,
    }));
    rebuildDeck(subjectFilter, topicFilter, kindFilter, scopeFilter, { cardsSource: nextAll });
  };

  const handleDeleteCustomCard = (cardId: string) => {
    const nextCustom = stored.customCards.filter((c) => c.id !== cardId);
    const nextAll = [...nextCustom, ...SEED_CARDS];
    setStored((prev) => {
      const nextProgress = { ...prev.progress };
      delete nextProgress[cardId];
      return {
        ...prev,
        customCards: nextCustom,
        progress: nextProgress,
      };
    });
    setDeckIds((prev) => prev.filter((id) => id !== cardId));
    if (deckIds.length <= 1) {
      rebuildDeck(subjectFilter, topicFilter, kindFilter, scopeFilter, { cardsSource: nextAll });
    }
  };

  const handleStartTopic = (topicId: string, desiredMode: StudyMode = 'flashcards') => {
    const topic = TOPIC_BY_ID[topicId];
    if (!topic) return;
    setSubjectFilter(topic.subject);
    setTopicFilter(topicId);
    setKindFilter('all');
    setScopeFilter('all');
    setMode(desiredMode);
    rebuildDeck(topic.subject, topicId, 'all', 'all');
    navigateToTab('trainer');
  };

  const handleStartQuickQuiz = () => {
    setSubjectFilter('all');
    setTopicFilter('all');
    setKindFilter('all');
    setScopeFilter('all');
    setMode('quiz');
    rebuildDeck('all', 'all', 'all', 'all', { shuffle: true });
    navigateToTab('trainer');
  };

  const handleReviewErrorsFromProgress = () => {
    setSubjectFilter('all');
    setTopicFilter('all');
    setKindFilter('all');
    setScopeFilter('review');
    setMode('flashcards');
    rebuildDeck('all', 'all', 'all', 'review', { shuffle: true });
    navigateToTab('trainer');
  };

  const handleResetAllProgress = () => {
    setStored((prev) => ({
      ...prev,
      progress: {},
      history: [],
      bestOverallStreak: 0,
    }));
    setScopeFilter('all');
    rebuildDeck(subjectFilter, topicFilter, kindFilter, 'all', { progressSource: {} });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#141923]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={navigateToTab}
        onStartQuiz={handleStartQuickQuiz}
      />

      <main className="flex-1">
        {activeTab === 'trainer' && (
          <TrainerView
            allCards={allCards}
            deckCards={deckCards}
            topics={TOPICS}
            progressMap={stored.progress}
            subjectFilter={subjectFilter}
            topicFilter={topicFilter}
            kindFilter={kindFilter}
            scopeFilter={scopeFilter}
            mode={mode}
            currentIndex={currentIndex}
            sessionAnswers={sessionAnswers}
            sessionFinished={sessionFinished}
            onChangeSubject={handleChangeSubject}
            onChangeTopic={handleChangeTopic}
            onChangeKind={handleChangeKind}
            onChangeScope={handleChangeScope}
            onChangeMode={handleChangeMode}
            onShuffle={handleShuffle}
            onResetSession={handleResetSession}
            onAnswer={handleAnswer}
            onNextCard={handleNextQuizCard}
            onUndo={handleUndo}
            onToggleBookmark={handleToggleBookmark}
            onRetryMissed={handleRetryMissed}
            onOpenTopics={() => navigateToTab('topics')}
          />
        )}

        {activeTab === 'topics' && (
          <TopicsView
            topics={TOPICS}
            cards={allCards}
            progressMap={stored.progress}
            onStartTopic={handleStartTopic}
          />
        )}

        {activeTab === 'reference' && (
          <ReferenceView
            cards={allCards}
            topics={TOPICS}
            progressMap={stored.progress}
            onToggleBookmark={handleToggleBookmark}
            onAddCustomCard={handleAddCustomCard}
            onDeleteCustomCard={handleDeleteCustomCard}
            onPracticeTopic={(id) => handleStartTopic(id, 'flashcards')}
          />
        )}

        {activeTab === 'variants' && (
          <VariantsView onPracticeTopic={(id) => handleStartTopic(id, 'flashcards')} />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            cards={allCards}
            topics={TOPICS}
            progressMap={stored.progress}
            history={stored.history}
            bestOverallStreak={stored.bestOverallStreak}
            onReviewErrors={handleReviewErrorsFromProgress}
            onStartTopic={(id) => handleStartTopic(id, 'flashcards')}
            onResetAllProgress={handleResetAllProgress}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6EC] py-5 px-4 sm:px-6 text-center text-xs text-[#6B7280]">
        Аксиома · По учебнику (главы 5–9, стр. 103–192): комплексные числа — системы линейных уравнений
      </footer>
    </div>
  );
}
