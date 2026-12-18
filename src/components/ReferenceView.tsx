import { useMemo, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, Plus, Search, Trash2 } from 'lucide-react';
import type { CardKind, CardProgress, StudyCard, SubjectId, Topic } from '../types/study';
import { KIND_LABELS, SUBJECT_LABELS, TOPIC_BY_ID } from '../data/curriculum';
import { filterCards, getCardStatus } from '../utils/studyEngine';
import { MathFormula } from './MathText';
import { RichMathText } from './RichMathText';
import { CustomCardDialog } from './CustomCardDialog';

const CHAPTER_IDS: SubjectId[] = ['ch5', 'ch6', 'ch7', 'ch8', 'ch9'];

interface ReferenceViewProps {
  cards: StudyCard[];
  topics: Topic[];
  progressMap: Record<string, CardProgress>;
  onToggleBookmark: (cardId: string) => void;
  onAddCustomCard: (card: StudyCard) => void;
  onDeleteCustomCard: (cardId: string) => void;
  onPracticeTopic: (topicId: string) => void;
}

export function ReferenceView({
  cards,
  topics,
  progressMap,
  onToggleBookmark,
  onAddCustomCard,
  onDeleteCustomCard,
  onPracticeTopic,
}: ReferenceViewProps) {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [kind, setKind] = useState<CardKind | 'all'>('all');
  const [expandedProofs, setExpandedProofs] = useState<Record<string, boolean>>({});
  const [expandAllProofs, setExpandAllProofs] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const filtered = useMemo(
    () =>
      filterCards(cards, progressMap, {
        subject,
        topicId: 'all',
        kind,
        scope: 'all',
        query,
      }),
    [cards, progressMap, subject, kind, query]
  );

  const proofsCount = useMemo(
    () => filtered.filter((c) => Boolean(c.proof)).length,
    [filtered]
  );

  const toggleProof = (cardId: string) => {
    setExpandedProofs((prev) => ({
      ...prev,
      [cardId]: !(expandAllProofs ? prev[cardId] !== false : Boolean(prev[cardId])),
    }));
  };

  const isProofOpen = (cardId: string) => {
    if (expandAllProofs) return expandedProofs[cardId] !== false;
    return Boolean(expandedProofs[cardId]);
  };

  const handleToggleAllProofs = () => {
    const next = !expandAllProofs;
    setExpandAllProofs(next);
    setExpandedProofs({});
  };

  const statusText = (cardId: string) => {
    const status = getCardStatus(progressMap[cardId]);
    if (status === 'mastered') return { label: 'Освоено', cls: 'text-[#047857]' };
    if (status === 'review') return { label: 'Повторить', cls: 'text-[#B45309]' };
    if (status === 'learning') return { label: 'В процессе', cls: 'text-[#1D4ED8]' };
    return { label: 'Новая', cls: 'text-[#6B7280]' };
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141923]">
            Справочник и доказательства
          </h1>
          <p className="text-sm sm:text-[15px] text-[#5A6475]">
            Полный конспект глав 5–9 ({filtered.length} из {cards.length} записей, с доказательством: {proofsCount}).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Добавить карточку
        </button>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-[#E2E6EC]">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="ref-search" className="sr-only">
            Поиск по теоремам, формулам и доказательствам
          </label>
          <input
            id="ref-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск: Муавр, Безу, Крамера, Лаплас, 7.1..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923] placeholder:text-[#94A3B8]"
          />
        </div>

        <label htmlFor="ref-subject" className="sr-only">
          Глава учебника
        </label>
        <select
          id="ref-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value as SubjectId | 'all')}
          className="h-9 px-2.5 text-xs sm:text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923] cursor-pointer"
        >
          <option value="all">Все главы (5–9)</option>
          {CHAPTER_IDS.map((ch) => (
            <option key={ch} value={ch}>
              {SUBJECT_LABELS[ch]}
            </option>
          ))}
        </select>

        <label htmlFor="ref-kind" className="sr-only">
          Тип записи
        </label>
        <select
          id="ref-kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as CardKind | 'all')}
          className="h-9 px-2.5 text-xs sm:text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923] cursor-pointer"
        >
          <option value="all">Все типы</option>
          <option value="theorem">Теоремы</option>
          <option value="corollary">Следствия</option>
          <option value="lemma">Леммы</option>
          <option value="definition">Определения</option>
          <option value="property">Свойства</option>
        </select>

        <button
          type="button"
          onClick={handleToggleAllProofs}
          disabled={proofsCount === 0}
          className="h-9 px-3 text-xs font-medium text-[#1D4ED8] bg-white border border-[#C7D2FE] hover:bg-[#F5F8FF] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {expandAllProofs ? 'Свернуть доказательства' : 'Раскрыть все доказательства'}
        </button>
      </div>

      {/* Reference Entries List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-10 text-center space-y-3">
          <h2 className="text-lg font-semibold text-[#141923]">Ничего не найдено</h2>
          <p className="text-sm text-[#5A6475]">
            Измените поисковый запрос или сбросьте фильтры.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSubject('all');
              setKind('all');
            }}
            className="px-4 py-2 text-sm font-medium text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E6EC] rounded-xl divide-y divide-[#ECEFF3]">
          {filtered.map((card) => {
            const topic = TOPIC_BY_ID[card.topicId];
            const st = statusText(card.id);
            const prog = progressMap[card.id];
            const openProof = isProofOpen(card.id);

            return (
              <article key={card.id} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280]">
                    <span className="font-medium text-[#141923]">
                      {SUBJECT_LABELS[card.subject]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{topic?.shortTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>{KIND_LABELS[card.kind]}</span>
                    {card.number && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#374151]">{card.number}</span>
                      </>
                    )}
                    {card.pageRef && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{card.pageRef}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${st.cls}`}>{st.label}</span>
                    {card.isCustom && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1D4ED8]">Своя карточка</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPracticeTopic(card.topicId)}
                      className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Тренировать тему
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(card.id)}
                      aria-label={
                        prog?.bookmarked
                          ? `Убрать «${card.title}» из избранного`
                          : `Добавить «${card.title}» в избранное`
                      }
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        prog?.bookmarked
                          ? 'text-[#1D4ED8]'
                          : 'text-[#94A3B8] hover:text-[#475569]'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={prog?.bookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                    {card.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomCard(card.id)}
                        aria-label={`Удалить «${card.title}»`}
                        className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#DC2626] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="text-base sm:text-lg font-bold text-[#141923]">{card.title}</h2>

                {card.answerLatex && (
                  <div className="py-3 px-4 rounded-lg bg-[#F5F8FF] border border-[#DBEAFE] overflow-x-auto">
                    <MathFormula latex={card.answerLatex} displayMode />
                  </div>
                )}

                <RichMathText text={card.answerText} className="text-sm text-[#374151]" />

                {card.conditions && (
                  <div className="text-xs text-[#5A6475]">
                    <span className="font-medium text-[#374151]">Замечание / условие: </span>
                    <RichMathText text={card.conditions} className="mt-0.5 text-xs text-[#5A6475]" />
                  </div>
                )}

                {card.proof && (
                  <div className="pt-2 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => toggleProof(card.id)}
                      aria-expanded={openProof}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] transition-colors cursor-pointer"
                    >
                      {openProof ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                      {openProof ? 'Скрыть доказательство' : 'Доказательство'}
                    </button>

                    {openProof && (
                      <div className="bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg p-4 sm:p-5 text-sm text-[#1F2937]">
                        <RichMathText text={card.proof} />
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <CustomCardDialog
        open={dialogOpen}
        topics={topics}
        onClose={() => setDialogOpen(false)}
        onCreate={onAddCustomCard}
      />
    </section>
  );
}
