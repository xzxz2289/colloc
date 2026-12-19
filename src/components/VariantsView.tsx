import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ListOrdered,
  Play,
} from 'lucide-react';
import { EXAM_VARIANTS, VARIANT_KIND_LABELS } from '../data/variants';
import { SUBJECT_LABELS } from '../data/curriculum';
import { MathFormula } from './MathText';
import { RichMathText } from './RichMathText';

interface VariantsViewProps {
  onPracticeTopic: (topicId: string) => void;
}

const KIND_ACCENT: Record<string, string> = {
  definition: 'text-[#0F766E]',
  property: 'text-[#B45309]',
  theorem: 'text-[#1D4ED8]',
  corollary: 'text-[#4338CA]',
  lemma: 'text-[#6D28D9]',
  remark: 'text-[#5A6475]',
};

export function VariantsView({ onPracticeTopic }: VariantsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(EXAM_VARIANTS[0].id);
  const [collapsedProofs, setCollapsedProofs] = useState<Record<string, boolean>>({});

  const activeIndex = useMemo(
    () => Math.max(0, EXAM_VARIANTS.findIndex((v) => v.id === selectedId)),
    [selectedId]
  );
  const variant = EXAM_VARIANTS[activeIndex];
  const prevVariant = activeIndex > 0 ? EXAM_VARIANTS[activeIndex - 1] : null;
  const nextVariant =
    activeIndex < EXAM_VARIANTS.length - 1 ? EXAM_VARIANTS[activeIndex + 1] : null;

  const proofSections = useMemo(
    () => variant.sections.filter((s) => Boolean(s.proof)),
    [variant]
  );
  const allProofsOpen = useMemo(
    () => proofSections.length > 0 && proofSections.every((s) => !collapsedProofs[s.id]),
    [proofSections, collapsedProofs]
  );

  const toggleProof = (sectionId: string) => {
    setCollapsedProofs((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const toggleAllProofs = () => {
    setCollapsedProofs((prev) => {
      const next = { ...prev };
      const shouldCollapse = allProofsOpen;
      for (const s of proofSections) {
        next[s.id] = shouldCollapse;
      }
      return next;
    });
  };

  const selectVariant = (id: string) => {
    setSelectedId(id);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const jumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="space-y-1 pb-5 border-b border-[#E2E6EC]">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141923]">
          Варианты к коллоквиуму
        </h1>
        <p className="text-sm sm:text-[15px] text-[#5A6475] max-w-3xl">
          Подробные ответы по учебнику на экзаменационные вопросы: определения, свойства, леммы,
          теоремы и следствия с полными доказательствами в порядке параграфов.
        </p>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
        {/* Variant Selector Rail */}
        <aside className="lg:sticky lg:top-24 min-w-0 space-y-1.5" aria-label="Список вариантов">
          <div className="text-xs font-medium text-[#6B7280] px-1 pb-1">
            Выберите вариант ({EXAM_VARIANTS.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {EXAM_VARIANTS.map((item) => {
              const isActive = item.id === variant.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectVariant(item.id)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`w-full text-left rounded-xl border px-4 py-3 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white border-[#1D4ED8] shadow-[inset_3px_0_0_#1D4ED8]'
                      : 'bg-white border-[#E2E6EC] hover:border-[#C7D2FE]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        isActive ? 'text-[#1D4ED8]' : 'text-[#5A6475]'
                      }`}
                    >
                      Вариант {item.number}
                    </span>
                    <span className="font-mono tabular-nums text-[#6B7280] shrink-0">
                      {item.chapters}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#141923] leading-snug">
                    {item.question}
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-[#6B7280]">
                    {item.pages} · {item.sections.length} разд.
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Variant Full Textbook Solution */}
        <article className="min-w-0 space-y-6">
          {/* Ticket Header Card */}
          <div className="bg-white border border-[#DDE2EA] rounded-xl p-5 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
              <span className="font-semibold text-[#1D4ED8]">Вариант {variant.number}</span>
              <span aria-hidden="true">·</span>
              <span>{SUBJECT_LABELS[variant.subject]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{variant.chapters}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{variant.pages}</span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#141923]">
                1. {variant.question}
              </h2>
              <p className="text-sm text-[#4B5565] leading-relaxed">{variant.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#ECEFF3]">
              <button
                type="button"
                onClick={toggleAllProofs}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#141923] bg-[#F3F5F8] hover:bg-[#E7EBF1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {allProofsOpen ? (
                  <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                {allProofsOpen ? 'Свернуть доказательства' : 'Раскрыть все доказательства'}
              </button>

              <button
                type="button"
                onClick={() => onPracticeTopic(variant.topicId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Тренировать карточки темы
              </button>
            </div>
          </div>

          {/* Ordered Answer Plan */}
          <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#374151]">
              <ListOrdered className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              Структура ответа (по порядку параграфов учебника)
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:text-[13px] text-[#4B5565]">
              {variant.plan.map((step, idx) => {
                const target = variant.sections[idx];
                return (
                  <li key={idx} className="min-w-0">
                    {target ? (
                      <button
                        type="button"
                        onClick={() => jumpToSection(target.id)}
                        className="text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
                      >
                        <span className="font-mono tabular-nums text-[#6B7280] mr-1.5">
                          {idx + 1}.
                        </span>
                        {step}
                      </button>
                    ) : (
                      <span>
                        <span className="font-mono tabular-nums text-[#6B7280] mr-1.5">
                          {idx + 1}.
                        </span>
                        {step}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Detailed Sections */}
          <div className="space-y-4">
            {variant.sections.map((section, idx) => {
              const isProofOpen = Boolean(section.proof) && !collapsedProofs[section.id];
              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 bg-white border border-[#E2E6EC] rounded-xl p-5 sm:p-7 space-y-4 min-w-0"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
                      <span className="font-mono tabular-nums text-[#6B7280]">
                        {idx + 1}.
                      </span>
                      <span className={`font-semibold ${KIND_ACCENT[section.kind]}`}>
                        {VARIANT_KIND_LABELS[section.kind]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#374151]">{section.number}</span>
                      {section.pageRef && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{section.pageRef}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-[#141923] leading-snug">
                      {section.title}
                    </h3>
                  </div>

                  {section.formulaLatex && (
                    <div className="py-3 px-4 rounded-lg bg-[#F5F8FF] border border-[#DBEAFE] text-[#0F172A] overflow-x-auto">
                      <MathFormula latex={section.formulaLatex} displayMode />
                    </div>
                  )}

                  <RichMathText
                    text={section.content}
                    className="text-sm sm:text-[15px] text-[#1F2937]"
                  />

                  {section.proof && (
                    <div className="pt-3 border-t border-[#ECEFF3] space-y-3">
                      <button
                        type="button"
                        onClick={() => toggleProof(section.id)}
                        aria-expanded={isProofOpen}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] transition-colors cursor-pointer"
                      >
                        {isProofOpen ? (
                          <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {isProofOpen ? 'Скрыть доказательство' : 'Показать доказательство'}
                      </button>

                      {isProofOpen && (
                        <div className="bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg p-4 sm:p-5 text-sm text-[#1F2937] min-w-0">
                          <RichMathText text={section.proof} />
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {/* Prev / Next Variant Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E6EC]">
            {prevVariant ? (
              <button
                type="button"
                onClick={() => selectVariant(prevVariant.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#374151] bg-white border border-[#D8DDE6] hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                Вариант {prevVariant.number}
              </button>
            ) : (
              <span />
            )}

            {nextVariant && (
              <button
                type="button"
                onClick={() => selectVariant(nextVariant.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#141923] bg-white border border-[#D8DDE6] hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer"
              >
                Вариант {nextVariant.number}
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
