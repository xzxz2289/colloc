import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CardKind, CustomCardInput, StudyCard, Topic } from '../types/study';
import { KIND_LABELS, SUBJECT_LABELS } from '../data/curriculum';
import { validateCustomCard, type ValidationErrors } from '../utils/studyEngine';
import { MathFormula } from './MathText';

const CARD_KINDS: CardKind[] = ['theorem', 'corollary', 'lemma', 'definition', 'property'];

interface CustomCardDialogProps {
  open: boolean;
  topics: Topic[];
  onClose: () => void;
  onCreate: (card: StudyCard) => void;
}

const EMPTY_FORM: CustomCardInput = {
  topicId: 'ch5-construction',
  kind: 'theorem',
  title: '',
  prompt: '',
  answerLatex: '',
  answerText: '',
  proof: '',
  hint: '',
  conditions: '',
};

export function CustomCardDialog({ open, topics, onClose, onCreate }: CustomCardDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [form, setForm] = useState<CustomCardInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setErrors({});
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateCustomCard(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const topic = topics.find((t) => t.id === form.topicId) ?? topics[0];
    const newCard: StudyCard = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      topicId: topic.id,
      subject: topic.subject,
      kind: form.kind,
      title: form.title.trim(),
      prompt: form.prompt.trim(),
      answerLatex: form.answerLatex.trim() || undefined,
      answerText: form.answerText.trim() || 'См. формулу выше.',
      proof: form.proof.trim() || undefined,
      hint: form.hint.trim() || 'Вспомните определение или теорему из учебника.',
      conditions: form.conditions.trim() || undefined,
      isCustom: true,
    };

    onCreate(newCard);
    setForm(EMPTY_FORM);
    setErrors({});
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="backdrop:bg-[#0F172A]/45 rounded-xl border border-[#DDE2EA] bg-white p-0 w-[calc(100%-2rem)] max-w-xl shadow-xl m-auto max-h-[90vh] overflow-y-auto"
      aria-labelledby="custom-card-title"
    >
      <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#ECEFF3]">
          <div>
            <h2 id="custom-card-title" className="text-lg font-bold text-[#141923]">
              Добавить свою карточку
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Карточка сохранится в браузере и появится в тренажёре и справочнике.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="p-1.5 -m-1.5 text-[#6B7280] hover:text-[#141923] rounded-lg cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="card-topic" className="block text-xs font-medium text-[#374151]">
              Тема
            </label>
            <select
              id="card-topic"
              value={form.topicId}
              onChange={(e) => setForm((prev) => ({ ...prev, topicId: e.target.value }))}
              className="w-full h-9 px-3 text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923]"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {SUBJECT_LABELS[t.subject]} · {t.shortTitle}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="card-kind" className="block text-xs font-medium text-[#374151]">
              Тип карточки
            </label>
            <select
              id="card-kind"
              value={form.kind}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, kind: e.target.value as CardKind }))
              }
              className="w-full h-9 px-3 text-sm bg-white border border-[#D8DDE6] rounded-lg text-[#141923]"
            >
              {CARD_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="card-title" className="block text-xs font-medium text-[#374151]">
            Название *
          </label>
          <input
            id="card-title"
            type="text"
            value={form.title}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, title: e.target.value }));
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="Например: Теорема Безу (следствие)"
            className="w-full h-9 px-3 text-sm border border-[#D8DDE6] rounded-lg text-[#141923]"
          />
          {errors.title && (
            <p className="text-xs text-[#B91C1C]" role="alert">
              {errors.title}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="card-prompt" className="block text-xs font-medium text-[#374151]">
            Вопрос на лицевой стороне *
          </label>
          <textarea
            id="card-prompt"
            rows={2}
            value={form.prompt}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, prompt: e.target.value }));
              if (errors.prompt) setErrors((prev) => ({ ...prev, prompt: undefined }));
            }}
            placeholder="Сформулируйте вопрос для самопроверки..."
            className="w-full px-3 py-2 text-sm border border-[#D8DDE6] rounded-lg text-[#141923] resize-none"
          />
          {errors.prompt && (
            <p className="text-xs text-[#B91C1C]" role="alert">
              {errors.prompt}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="card-latex" className="block text-xs font-medium text-[#374151]">
            Ключевая формула в формате LaTeX (необязательно)
          </label>
          <input
            id="card-latex"
            type="text"
            value={form.answerLatex}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, answerLatex: e.target.value }));
              if (errors.answer) setErrors((prev) => ({ ...prev, answer: undefined }));
            }}
            placeholder="f(\\alpha) = r"
            className="w-full h-9 px-3 text-sm font-mono border border-[#D8DDE6] rounded-lg text-[#141923]"
          />
          {form.answerLatex.trim() && (
            <div className="mt-1.5 py-2 px-3 rounded-lg bg-[#F5F8FF] border border-[#DBEAFE] text-sm overflow-x-auto">
              <MathFormula latex={form.answerLatex.trim()} displayMode />
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="card-answer-text" className="block text-xs font-medium text-[#374151]">
            Формулировка / ответ (поддерживается $...$ и $$...$$)
          </label>
          <textarea
            id="card-answer-text"
            rows={2}
            value={form.answerText}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, answerText: e.target.value }));
              if (errors.answer) setErrors((prev) => ({ ...prev, answer: undefined }));
            }}
            placeholder="Формулировка теоремы или определения..."
            className="w-full px-3 py-2 text-sm border border-[#D8DDE6] rounded-lg text-[#141923] resize-none"
          />
          {errors.answer && (
            <p className="text-xs text-[#B91C1C]" role="alert">
              {errors.answer}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="card-proof" className="block text-xs font-medium text-[#374151]">
            Доказательство (необязательно, поддерживается LaTeX $...$)
          </label>
          <textarea
            id="card-proof"
            rows={3}
            value={form.proof}
            onChange={(e) => setForm((prev) => ({ ...prev, proof: e.target.value }))}
            placeholder="Ход доказательства..."
            className="w-full px-3 py-2 text-sm border border-[#D8DDE6] rounded-lg text-[#141923]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="card-hint" className="block text-xs font-medium text-[#374151]">
              Подсказка
            </label>
            <input
              id="card-hint"
              type="text"
              value={form.hint}
              onChange={(e) => setForm((prev) => ({ ...prev, hint: e.target.value }))}
              placeholder="Короткий ориентир..."
              className="w-full h-9 px-3 text-sm border border-[#D8DDE6] rounded-lg text-[#141923]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="card-conditions" className="block text-xs font-medium text-[#374151]">
              Условие / замечание
            </label>
            <input
              id="card-conditions"
              type="text"
              value={form.conditions}
              onChange={(e) => setForm((prev) => ({ ...prev, conditions: e.target.value }))}
              placeholder="Например: deg f ≥ 1"
              className="w-full h-9 px-3 text-sm border border-[#D8DDE6] rounded-lg text-[#141923]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#ECEFF3]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#374151] hover:text-[#141923] rounded-lg transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
          >
            Сохранить карточку
          </button>
        </div>
      </form>
    </dialog>
  );
}
