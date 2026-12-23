import { ContentType, QuestionType } from "../types/Form.types";

export interface SplitScoreInfo {
  /** Least the question's own answer can be worth once follow-ups are shown */
  ownMin: number;
  /** Most it can be worth while at least one scored follow-up is shown */
  ownMax: number;
  /** Follow-ups that can be shown together add up to more than the question */
  isOverBudget: boolean;
}

const isMultiChoice = (type: QuestionType) =>
  type === QuestionType.CheckBox || type === QuestionType.MultipleSelection;

/**
 * Default conditional scoring: a question's own answer is worth its score
 * minus the follow-ups that were shown (the backend's ConditionalScoringService
 * does the scoring; this only explains it while scores are being set).
 * Returns undefined when the split doesn't apply.
 */
export const getSplitScoreInfo = (
  question: ContentType,
  findChildScore: (contentId?: string, contentIdx?: number) => number,
): SplitScoreInfo | undefined => {
  const score = question.score ?? 0;
  if (
    score <= 0 ||
    question.isBonusScore ||
    question.useSharedScore ||
    question.useChildScoreSum ||
    !question.conditional?.length
  ) {
    return undefined;
  }

  // Points of the follow-ups behind each option
  const pointsByOption = new Map<number, number>();
  for (const con of question.conditional) {
    const points = findChildScore(con.contentId, con.contentIdx);
    const option = con.key ?? 0;
    if (points > 0) pointsByOption.set(option, (pointsByOption.get(option) ?? 0) + points);
  }
  if (pointsByOption.size === 0) return undefined;

  const perOption = [...pointsByOption.values()];
  const most = isMultiChoice(question.type)
    ? perOption.reduce((sum, points) => sum + points, 0)
    : Math.max(...perOption);

  return {
    ownMin: Math.max(0, score - most),
    ownMax: Math.max(0, score - Math.min(...perOption)),
    isOverBudget: most > score,
  };
};
