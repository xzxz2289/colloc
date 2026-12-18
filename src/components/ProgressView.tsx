import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CardProgress, SessionRecord, StudyCard, Topic } from '../types/study';
import { SUBJECT_LABELS } from '../data/curriculum';
import {
  computeOverallStats,
  computeTopicStats,
  formatShortDate,
  getAccuracyTone,
} from '../utils/studyEngine';

interface ProgressViewProps {
  cards: StudyCard[];
  topics: Topic[];
  progressMap: Record<string, CardProgress>;
  history: SessionRecord[];
  bestOverallStreak: number;
  onReviewErrors: () => void;
  onStartTopic: (topicId: string) => void;
  onResetAllProgress: () => void;
}

export function ProgressView({
  cards,
  topics,
  progressMap,
  history,
  bestOverallStreak,
  onReviewErrors,
  onStartTopic,
  onResetAllProgress,
}: ProgressViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const overall = computeOverallStats(cards, progressMap);
  const topicStats = computeTopicStats(topics, cards, progressMap);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141923]">
            Прогресс и готовность
          </h1>
          <p className="text-sm sm:text-[15px] text-[#5A6475]">
            Статистика сохраняется автоматически в вашем браузере.
          </p>
        </div>

        {overall.reviewCards > 0 && (
          <button
            type="button"
            onClick={onReviewErrors}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            Повторить ошибки ({overall.reviewCards})
          </button>
        )}
      </div>

      {/* Overview Metrics */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <div className="text-xs text-[#6B7280]">Всего ответов</div>
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-medium tabular-nums text-[#141923]">
            {overall.totalAttempts}
          </div>
          <div className="mt-0.5 text-xs text-[#6B7280]">
            Верно: {overall.totalCorrect} · Ошибок: {overall.totalIncorrect}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280]">Общая точность</div>
          <div
            className={`mt-1 font-mono text-2xl sm:text-3xl font-medium tabular-nums ${getAccuracyTone(
              overall.accuracy,
              overall.totalAttempts > 0
            )}`}
          >
            {overall.totalAttempts > 0 ? `${overall.accuracy}%` : '—'}
          </div>
          <div className="mt-0.5 text-xs text-[#6B7280]">
            По всем попыткам
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280]">Освоено карточек</div>
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-medium tabular-nums text-[#141923]">
            {overall.masteredCards}
            <span className="text-base text-[#6B7280]"> / {overall.totalCards}</span>
          </div>
          <div className="mt-0.5 text-xs text-[#6B7280]">
            В избранном: {overall.bookmarkedCards}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#6B7280]">Лучшая серия</div>
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-medium tabular-nums text-[#141923]">
            {bestOverallStreak}
          </div>
          <div className="mt-0.5 text-xs text-[#6B7280]">
            Правильных подряд
          </div>
        </div>
      </div>

      {/* Per-Topic Mastery Breakdown */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-[#141923]">Освоение по темам</h2>
        <div className="bg-white border border-[#E2E6EC] rounded-xl divide-y divide-[#ECEFF3]">
          {topicStats.map((item) => (
            <div
              key={item.topic.id}
              className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-[#6B7280]">
                  <span>{SUBJECT_LABELS[item.topic.subject]}</span>
                  <span aria-hidden="true">·</span>
                  <span>§ {item.topic.chapter}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.topic.pages}</span>
                </div>
                <div className="text-sm sm:text-[15px] font-semibold text-[#141923] truncate">
                  {item.topic.title}
                </div>
              </div>

              <div className="flex items-center gap-4 sm:w-[300px] shrink-0">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-[#5A6475]">
                      {item.masteredCards}/{item.totalCards}
                    </span>
                    <span
                      className={
                        item.masteryPercent === 100
                          ? 'text-[#047857]'
                          : item.masteryPercent > 0
                          ? 'text-[#1D4ED8]'
                          : 'text-[#6B7280]'
                      }
                    >
                      {item.masteryPercent}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#ECEFF3] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        item.masteryPercent === 100 ? 'bg-[#047857]' : 'bg-[#1D4ED8]'
                      }`}
                      style={{ width: `${item.masteryPercent}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStartTopic(item.topic.id)}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Учить
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Session History */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-[#141923]">История сессий</h2>
        {history.length === 0 ? (
          <div className="bg-white border border-[#E2E6EC] rounded-xl p-8 text-center text-sm text-[#5A6475]">
            Завершённые сессии появятся здесь после прохождения подборки карточек или викторины.
          </div>
        ) : (
          <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[#E2E6EC] text-xs text-[#6B7280]">
                <tr>
                  <th className="py-3 px-5 font-medium">Дата</th>
                  <th className="py-3 px-4 font-medium">Раздел / тема</th>
                  <th className="py-3 px-4 font-medium">Режим</th>
                  <th className="py-3 px-4 font-medium text-right">Верно</th>
                  <th className="py-3 px-5 font-medium text-right">Точность</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFF3]">
                {history.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#F9FAFB]">
                    <td className="py-3 px-5 text-xs text-[#5A6475] whitespace-nowrap font-mono tabular-nums">
                      {formatShortDate(rec.completedAt)}
                    </td>
                    <td className="py-3 px-4 text-[#141923] font-medium max-w-[260px] truncate">
                      {rec.subjectLabel}
                    </td>
                    <td className="py-3 px-4 text-[#5A6475] whitespace-nowrap">
                      {rec.mode === 'flashcards' ? 'Карточки' : 'Викторина'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141923] whitespace-nowrap">
                      {rec.correct} / {rec.total}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono tabular-nums font-medium whitespace-nowrap ${getAccuracyTone(
                        rec.accuracy,
                        true
                      )}`}
                    >
                      {rec.accuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inline Reset Confirmation */}
      <div className="pt-4 border-t border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6B7280]">
          Сброс очистит историю ответов и статусы карточек, но сохранит добавленные вами карточки.
        </p>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#B91C1C]">Точно сбросить?</span>
            <button
              type="button"
              onClick={() => {
                onResetAllProgress();
                setConfirmReset(false);
              }}
              className="px-3 py-1.5 text-xs font-medium text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg cursor-pointer"
            >
              Да, сбросить
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D8DDE6] rounded-lg cursor-pointer"
            >
              Отмена
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5A6475] hover:text-[#B91C1C] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Сбросить статистику
          </button>
        )}
      </div>
    </section>
  );
}
