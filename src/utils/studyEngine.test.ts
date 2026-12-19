import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCardAnswer,
  computeOverallStats,
  computeSessionStats,
  computeTopicStats,
  filterCards,
  generateQuizOptions,
  getCardStatus,
  shuffleCards,
  toggleCardBookmark,
  validateCustomCard,
} from './studyEngine';
import { SEED_CARDS, TOPICS } from '../data/curriculum';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('applyCardAnswer tracks attempts, streaks, and resets streak on error', () => {
  let map = applyCardAnswer({}, 'ch5-def-5-1-2', 'correct', 100);
  assert.equal(map['ch5-def-5-1-2'].attempts, 1);
  assert.equal(map['ch5-def-5-1-2'].correct, 1);
  assert.equal(map['ch5-def-5-1-2'].streak, 1);
  assert.equal(getCardStatus(map['ch5-def-5-1-2']), 'mastered');

  map = applyCardAnswer(map, 'ch5-def-5-1-2', 'incorrect', 200);
  assert.equal(map['ch5-def-5-1-2'].attempts, 2);
  assert.equal(map['ch5-def-5-1-2'].correct, 1);
  assert.equal(map['ch5-def-5-1-2'].incorrect, 1);
  assert.equal(map['ch5-def-5-1-2'].streak, 0);
  assert.equal(getCardStatus(map['ch5-def-5-1-2']), 'review');

  map = applyCardAnswer(map, 'ch5-def-5-1-2', 'correct', 300);
  assert.equal(getCardStatus(map['ch5-def-5-1-2']), 'mastered');
});

test('computeSessionStats computes accuracy, best streak, and missed card ids', () => {
  const stats = computeSessionStats([
    { cardId: 'a', result: 'correct', timestamp: 1 },
    { cardId: 'b', result: 'correct', timestamp: 2 },
    { cardId: 'c', result: 'incorrect', timestamp: 3 },
    { cardId: 'd', result: 'correct', timestamp: 4 },
  ]);

  assert.equal(stats.totalAnswered, 4);
  assert.equal(stats.correct, 3);
  assert.equal(stats.incorrect, 1);
  assert.equal(stats.accuracy, 75);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.bestStreak, 2);
  assert.deepEqual(stats.missedCardIds, ['c']);
});

test('filterCards respects chapter, topic, kind, scope, proof text, and theorem number', () => {
  let map = applyCardAnswer({}, 'ch7-thm-7-7', 'incorrect', 10);
  map = toggleCardBookmark(map, 'ch9-thm-9-2');

  const ch7Only = filterCards(SEED_CARDS, map, {
    subject: 'ch7',
    topicId: 'all',
    kind: 'all',
    scope: 'all',
    query: '',
  });
  assert.equal(ch7Only.length, 37);
  assert.ok(ch7Only.every((c) => c.subject === 'ch7'));
  assert.ok(ch7Only.some((c) => c.id === 'ch7-def-polynomial'));

  const ch9Only = filterCards(SEED_CARDS, map, {
    subject: 'ch9',
    topicId: 'all',
    kind: 'all',
    scope: 'all',
    query: '',
  });
  assert.equal(ch9Only.length, 8);

  const reviewOnly = filterCards(SEED_CARDS, map, {
    subject: 'all',
    topicId: 'all',
    kind: 'all',
    scope: 'review',
    query: '',
  });
  assert.deepEqual(reviewOnly.map((c) => c.id), ['ch7-thm-7-7']);

  const bookmarkedOnly = filterCards(SEED_CARDS, map, {
    subject: 'all',
    topicId: 'all',
    kind: 'all',
    scope: 'bookmarked',
    query: '',
  });
  assert.deepEqual(bookmarkedOnly.map((c) => c.id), ['ch9-thm-9-2']);

  const numberSearch = filterCards(SEED_CARDS, map, {
    subject: 'all',
    topicId: 'all',
    kind: 'corollary',
    scope: 'all',
    query: '7.4',
  });
  assert.ok(numberSearch.some((c) => c.id === 'ch7-cor-7-4'));

  const proofSearch = filterCards(SEED_CARDS, map, {
    subject: 'all',
    topicId: 'all',
    kind: 'all',
    scope: 'all',
    query: 'Крамера',
  });
  assert.ok(proofSearch.some((c) => c.id === 'ch9-thm-9-2'));
});

test('shuffleCards preserves all elements deterministically with seeded RNG', () => {
  const input = [1, 2, 3, 4, 5, 6];
  const shuffled = shuffleCards(input, makeSeededRng(42));
  assert.deepEqual(input, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6]);
  assert.notDeepEqual(shuffled, input);
});

test('generateQuizOptions produces 4 unique options containing the target card', () => {
  const target = SEED_CARDS.find((c) => c.id === 'ch7-thm-7-7')!;
  const options = generateQuizOptions(target, SEED_CARDS, 4, makeSeededRng(7));
  assert.equal(options.length, 4);
  assert.equal(options.filter((o) => o.isCorrect).length, 1);
  assert.equal(options.find((o) => o.isCorrect)?.cardId, target.id);
  const uniqueIds = new Set(options.map((o) => o.cardId));
  assert.equal(uniqueIds.size, 4);
});

test('computeOverallStats and computeTopicStats aggregate accurately across chapters 5-9', () => {
  let map = applyCardAnswer({}, 'ch5-def-5-1-2', 'correct', 1);
  map = applyCardAnswer(map, 'ch5-prop-ext', 'incorrect', 2);

  const overall = computeOverallStats(SEED_CARDS, map);
  assert.equal(overall.totalCards, 94);
  assert.equal(overall.studiedCards, 2);
  assert.equal(overall.masteredCards, 1);
  assert.equal(overall.reviewCards, 1);
  assert.equal(overall.accuracy, 50);

  const topicStats = computeTopicStats(TOPICS, SEED_CARDS, map);
  assert.equal(topicStats.length, 15);
  const ch5Construction = topicStats.find((s) => s.topic.id === 'ch5-construction')!;
  assert.equal(ch5Construction.totalCards, 4);
  assert.equal(ch5Construction.masteredCards, 1);
  assert.equal(ch5Construction.reviewCards, 1);
  assert.equal(ch5Construction.accuracy, 50);
});

test('validateCustomCard rejects empty required fields and accepts valid input with optional proof', () => {
  const invalid = validateCustomCard({
    topicId: 'ch5-construction',
    kind: 'theorem',
    title: '  ',
    prompt: '',
    answerLatex: '',
    answerText: '',
    proof: '',
    hint: '',
    conditions: '',
  });
  assert.ok(invalid.title);
  assert.ok(invalid.prompt);
  assert.ok(invalid.answer);

  const valid = validateCustomCard({
    topicId: 'ch7-roots',
    kind: 'corollary',
    title: 'Следствие теоремы Безу',
    prompt: 'Когда $f(x)$ делится на $x - \\alpha$ без остатка?',
    answerLatex: 'f(\\alpha) = 0 \\iff (x - \\alpha) \\mid f(x)',
    answerText: '',
    proof: 'По теореме Безу остаток $r = f(\\alpha)$.',
    hint: '',
    conditions: '',
  });
  assert.equal(Object.keys(valid).length, 0);
});
