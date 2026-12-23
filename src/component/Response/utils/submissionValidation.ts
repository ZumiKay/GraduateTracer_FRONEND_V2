import { ContentType, QuestionType } from "../../../types/Form.types";
import { FormResponse } from "../hooks/useFormResponses";

type VisibilityCheck = (question: ContentType, responses: FormResponse[]) => boolean;

const isBlank = (value: unknown): boolean =>
  value === null || value === undefined || (typeof value === "string" && value.trim() === "");

export const isAnswerEmpty = (value: unknown): boolean => {
  if (isBlank(value)) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "number") return isNaN(value);
  if (typeof value === "object" && value !== null && !(value instanceof Date)) {
    if ("start" in value || "end" in value) {
      const range = value as { start?: unknown; end?: unknown };
      return isBlank(range.start) || isBlank(range.end);
    }
  }
  return false;
};

/**
 * The answers to send: what was saved for every page, with the answers on
 * screen on top (saving runs a second behind). Cleared answers and answers to
 * follow-ups that are now hidden are left out.
 */
export const collectAnswers = (
  saved: FormResponse[],
  current: FormResponse[],
  questions: ContentType[],
  isVisible: VisibilityCheck,
): FormResponse[] => {
  const byQuestion = new Map<string, FormResponse>();
  for (const r of [...saved, ...current]) byQuestion.set(r.question, r);
  let answers = [...byQuestion.values()].filter((r) => !isAnswerEmpty(r.response));

  // Hiding one follow-up can hide the ones under it, so repeat until stable
  const questionById = new Map(questions.map((q) => [q._id, q] as const));
  for (;;) {
    const visible = answers.filter((r) => {
      const question = questionById.get(r.question);
      return !question || isVisible(question, answers);
    });
    if (visible.length === answers.length) return visible;
    answers = visible;
  }
};

/** Message naming the required questions still to answer, or null if there are none */
export const findMissingRequired = (
  visibleQuestions: ContentType[],
  answers: FormResponse[],
): string | null => {
  const answered = new Set(answers.map((r) => r.question));
  const missing = visibleQuestions.filter(
    (q) => q.require && q.type !== QuestionType.Text && !answered.has(q._id ?? ""),
  );
  if (missing.length === 0) return null;
  const labels = missing.map((q) => `Question ${q.questionId ?? q.qIdx}`);
  return `Please answer the required questions: ${labels.join(", ")}`;
};
