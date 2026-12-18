import { BookOpen, Play } from 'lucide-react';
import type { CardProgress, StudyCard, StudyMode, SubjectId, Topic } from '../types/study';
import { CHAPTER_TITLES } from '../data/curriculum';
import { computeTopicStats } from '../utils/studyEngine';

const CHAPTER_IDS: SubjectId[] = ['ch5', 'ch6', 'ch7', 'ch8', 'ch9'];

function pluralCards(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} карточка`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} карточки`;
  return `${n} карточек`;
}

function pluralTopics(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} тема`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} темы`;
  return `${n} тем`;
}

interface TopicsViewProps {
  topics: Topic[];
  cards: StudyCard[];
  progressMap: Record<string, CardProgress>;
  onStartTopic: (topicId: string, mode: StudyMode) => void;
}

export function TopicsView({ topics, cards, progressMap, onStartTopic }: TopicsViewProps) {
  const stats = computeTopicStats(topics, cards, progressMap);

  const renderGroup = (subject: SubjectId) => {
    const groupStats = stats.filter((s) => s.topic.subject === subject);
    const totalCards = groupStats.reduce((sum, g) => sum + g.totalCards, 0);
    const totalTheorems = cards.filter(
      (c) => c.subject === subject && (c.kind === 'theorem' || c.kind === 'corollary' || c.kind === 'lemma')
    ).length;

    return (
      <div key={subject} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[#E2E6EC] pb-2.5">
          <h2 className="text-xl font-bold text-[#141923]">{CHAPTER_TITLES[subject]}</h2>
          <span className="text-xs font-mono tabular-nums text-[#6B7280]">
            {pluralTopics(groupStats.length)} · {pluralCards(totalCards)} · теорем/следств./лемм: {totalTheorems}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groupStats.map((item) => (
            <article
              key={item.topic.id}
              className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col justify-between gap-5 hover:border-[#C5CDD9] transition-colors"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#6B7280]">
                  <span className="font-mono tabular-nums">
                    § {item.topic.chapter} · {item.topic.pages}
                  </span>
                  <span>
                    {item.masteredCards} из {item.totalCards} освоено
                    {item.reviewCards > 0 ? ` · ${item.reviewCards} на повтор` : ''}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#141923] leading-snug">
                  {item.topic.title}
                </h3>
                <p className="text-sm text-[#5A6475] leading-relaxed">
                  {item.topic.description}
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#6B7280]">
                    <span>Прогресс освоения</span>
                    <span
                      className={`font-mono tabular-nums font-medium ${
                        item.masteryPercent === 100
                          ? 'text-[#047857]'
                          : item.masteryPercent > 0
                          ? 'text-[#1D4ED8]'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      {item.masteryPercent}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#ECEFF3] rounded-full overflow-hidden" aria-hidden="true">
                    <div
                      className={`h-full transition-all duration-300 ${
                        item.masteryPercent === 100 ? 'bg-[#047857]' : 'bg-[#1D4ED8]'
                      }`}
                      style={{ width: `${item.masteryPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartTopic(item.topic.id, 'flashcards')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    Карточки
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartTopic(item.topic.id, 'quiz')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#141923] bg-white border border-[#D8DDE6] hover:bg-[#F3F4F6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    Викторина
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141923]">
          Оглавление учебника (главы 5–9)
        </h1>
        <p className="text-sm sm:text-[15px] text-[#5A6475] max-w-2xl">
          Материал строго по учебнику, стр. 103–192: от комплексных чисел до систем линейных уравнений включительно.
        </p>
      </div>

      {CHAPTER_IDS.map((ch) => renderGroup(ch))}
    </section>
  );
}
