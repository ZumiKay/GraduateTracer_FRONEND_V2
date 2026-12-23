import { getSplitScoreInfo } from "../utils/splitScore";
import { ContentType, QuestionType } from "../types/Form.types";

const scores: Record<string, number> = { a: 5, b: 5, c: 10, zero: 0 };
const find = (id?: string) => scores[id ?? ""] ?? 0;
const parent = (type: QuestionType, children: string[], extra: Partial<ContentType> = {}) =>
  ({
    type,
    score: 15,
    conditional: children.map((contentId, key) => ({ key, contentId })),
    ...extra,
  }) as ContentType;

describe("getSplitScoreInfo", () => {
  it("checkbox: takes out every follow-up that can be shown together", () => {
    expect(getSplitScoreInfo(parent(QuestionType.CheckBox, ["a", "b"]), find)).toEqual({
      ownMin: 5,
      ownMax: 10,
      isOverBudget: false,
    });
  });

  it("single choice: only one option's follow-up counts at a time", () => {
    expect(getSplitScoreInfo(parent(QuestionType.MultipleChoice, ["c", "c"]), find)).toEqual({
      ownMin: 5,
      ownMax: 5,
      isOverBudget: false,
    });
  });

  it("flags follow-ups that add up to more than the question", () => {
    const info = getSplitScoreInfo(parent(QuestionType.CheckBox, ["c", "c"]), find);
    expect(info).toMatchObject({ ownMin: 0, isOverBudget: true });
  });

  it("doesn't apply to other modes or unscored follow-ups", () => {
    const type = QuestionType.CheckBox;
    expect(getSplitScoreInfo(parent(type, ["a"], { useSharedScore: true }), find)).toBeUndefined();
    expect(getSplitScoreInfo(parent(type, ["a"], { useChildScoreSum: true }), find)).toBeUndefined();
    expect(getSplitScoreInfo(parent(type, ["a"], { isBonusScore: true }), find)).toBeUndefined();
    expect(getSplitScoreInfo(parent(type, ["zero"]), find)).toBeUndefined();
  });
});
