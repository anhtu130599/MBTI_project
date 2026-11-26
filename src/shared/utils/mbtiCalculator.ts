// Cấu hình các cặp tính cách và giá trị tương ứng
const mbtiPairs = [
  { key: 'EI', positive: 'E', negative: 'I' },
  { key: 'SN', positive: 'S', negative: 'N' },
  { key: 'TF', positive: 'T', negative: 'F' },
  { key: 'JP', positive: 'J', negative: 'P' },
];

export interface MBTIScores {
  E: number;
  I: number;
  S: number;
  N: number;
  T: number;
  F: number;
  J: number;
  P: number;
}

export interface MBTICalculationResult {
  type: string;
  scores: MBTIScores;
  percentages: MBTIScores;
  total_questions: number;
  matchedAnswers: number;
}

export interface ScorableQuestion {
  _id: unknown;
  options: Array<{ id?: string; _id?: unknown; value?: string }>;
}

/**
 * Calculates MBTI personality type, raw trait counts, and exact 100%-summed dimension percentages
 * from submitted question-option answers against the active database questions.
 */
export function calculateMBTIFromQuestions(
  answers: Record<string, string>,
  questions: ScorableQuestion[]
): MBTICalculationResult {
  const scores: MBTIScores = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
  let matchedAnswers = 0;

  for (const [questionId, optionId] of Object.entries(answers)) {
    const question = questions.find((q) => String(q._id) === questionId);
    if (!question) continue;

    const option = question.options.find(
      (opt) => opt.id === optionId || (opt._id !== undefined && String(opt._id) === optionId)
    );
    if (!option || !option.value) continue;

    const trait = option.value as keyof MBTIScores;
    if (trait in scores) {
      scores[trait]++;
      matchedAnswers++;
    }
  }

  const percentages: MBTIScores = { E: 50, I: 50, S: 50, N: 50, T: 50, F: 50, J: 50, P: 50 };

  const computePairPercentages = (
    a: keyof MBTIScores,
    b: keyof MBTIScores
  ) => {
    const total = scores[a] + scores[b];
    if (total > 0) {
      const pctA = Math.round((scores[a] / total) * 100);
      percentages[a] = pctA;
      percentages[b] = 100 - pctA;
    } else {
      percentages[a] = 50;
      percentages[b] = 50;
    }
  };

  computePairPercentages('E', 'I');
  computePairPercentages('S', 'N');
  computePairPercentages('T', 'F');
  computePairPercentages('J', 'P');

  const type = [
    scores.E >= scores.I ? 'E' : 'I',
    scores.S >= scores.N ? 'S' : 'N',
    scores.T >= scores.F ? 'T' : 'F',
    scores.J >= scores.P ? 'J' : 'P',
  ].join('');

  return {
    type,
    scores,
    percentages,
    total_questions: matchedAnswers,
    matchedAnswers,
  };
}

export function calculateMBTIResult(
  answers: Record<string, string>,
  questions: { _id: string; category: string }[]
): string {
  const score: Record<string, number> = { EI: 0, SN: 0, TF: 0, JP: 0 };
  questions.forEach((q) => {
    const answer = answers[q._id];
    const pair = mbtiPairs.find((p) => p.key === q.category);
    if (answer && pair) {
      score[pair.key] += answer === pair.positive ? 1 : -1;
    }
  });
  return mbtiPairs.map((pair) => (score[pair.key] >= 0 ? pair.positive : pair.negative)).join('');
}
