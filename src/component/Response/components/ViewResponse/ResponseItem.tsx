import React, { useMemo } from "react";
import { Card, Chip } from "@heroui/react";
import { RangeValue } from "@heroui/react";
import {
  AnswerKeyPairValueType,
  ResponseSetType,
  ResponseValueType,
} from "../../Response.type";
import {
  AnswerKey,
  ChoiceQuestionType,
  ContentType,
  QuestionType,
} from "../../../../types/Form.types";
import { ConditionalIndicator } from "../ConditionalIndicator";
import StyledTiptap from "../StyledTiptap";
import { isResponseEmpty } from "../../../../utils/responseUtils";
import { ScoreModeInput } from "../../../FormComponent/Solution/ScoreComponent";

interface ResponseItemProps {
  response: ResponseSetType;
  question: ContentType;
  isAutoScore: boolean;
  isQuizForm: boolean;
  allQuestions: ContentType[];
  onScoreUpdate?: (questionId: string, score: number, comment?: string) => void;
  responseId?: string;
}

const isRangeType = (qType: QuestionType) =>
  qType === QuestionType.RangeDate || qType === QuestionType.RangeNumber;

const isChoiceType = (qType: QuestionType) =>
  qType === QuestionType.CheckBox ||
  qType === QuestionType.MultipleChoice ||
  qType === QuestionType.Selection ||
  qType === QuestionType.MultipleSelection;

const getChoiceOptions = (question: ContentType): ChoiceQuestionType[] => {
  switch (question.type) {
    case QuestionType.CheckBox:
      return question.checkbox || [];
    case QuestionType.MultipleChoice:
      return question.multiple || [];
    case QuestionType.Selection:
    case QuestionType.MultipleSelection:
      return question.selection || [];
    default:
      return [];
  }
};

// Chips default to a single nowrap line; long option text must wrap on narrow screens.
const WRAPPING_CHIP = {
  base: "font-medium h-auto min-h-7 max-w-full whitespace-normal py-0.5",
  content: "whitespace-normal break-words",
};

const ResponseItem = React.memo<ResponseItemProps>(
  ({
    response: resp,
    question,
    isQuizForm,
    isAutoScore,
    allQuestions,
    onScoreUpdate,
    responseId,
  }) => {
    const isTextType = question?.type === QuestionType.Text;
    const canScore = isQuizForm && !isTextType;

    const questionTypeInfo = useMemo(
      () => ({
        isRange: isRangeType(question.type),
        isChoice: isChoiceType(question.type),
      }),
      [question.type],
    );

    const choiceOptions = useMemo(
      () => (questionTypeInfo.isChoice ? getChoiceOptions(question) : []),
      [questionTypeInfo.isChoice, question],
    );

    const userSelectedIndices = useMemo(() => {
      if (!questionTypeInfo.isChoice) return new Set<number>();

      const response = resp.response as AnswerKeyPairValueType;
      if (!response || !response.key) return new Set<number>();

      if (Array.isArray(response.key)) {
        return new Set(response.key);
      }
      return new Set([response.key]);
    }, [questionTypeInfo.isChoice, resp.response]);

    const correctAnswerIndices = useMemo(() => {
      if (!questionTypeInfo.isChoice || !isQuizForm || !question.answer)
        return new Set<number>();

      const answer = question.answer as AnswerKey;
      if (!answer || answer.answer === undefined || answer.answer === null)
        return new Set<number>();

      if (Array.isArray(answer.answer)) {
        return new Set(answer.answer as number[]);
      }

      if (typeof answer.answer === "number") {
        return new Set([answer.answer]);
      }

      return new Set<number>();
    }, [questionTypeInfo.isChoice, isQuizForm, question.answer]);

    const renderRangeContent = () => {
      const userResponse = resp.response as unknown as RangeValue<
        string | number
      >;

      let answerKeyRange: RangeValue<string | number> | null = null;
      if (question.answer) {
        if (
          typeof question.answer === "object" &&
          "answer" in question.answer
        ) {
          const answerKey = question.answer as AnswerKey;
          if (
            answerKey.answer &&
            typeof answerKey.answer === "object" &&
            "start" in answerKey.answer
          ) {
            answerKeyRange = answerKey.answer as RangeValue<string | number>;
          }
        } else if (
          typeof question.answer === "object" &&
          "start" in question.answer
        ) {
          // Direct RangeValue
          answerKeyRange = question.answer as unknown as RangeValue<
            string | number
          >;
        }
      }

      return (
        <div className="space-y-4">
          {isQuizForm && answerKeyRange && (
            <div className=" bg-green-50 dark:bg-green-900/20 border-2 border-green-400 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-full bg-green-200 dark:bg-green-800/40 flex items-center justify-center">
                  <span className="text-green-700 dark:text-green-300 text-xs font-bold">✓</span>
                </div>
                <span className="text-sm font-bold text-green-800 dark:text-green-200 uppercase tracking-wider">
                  Answer Key
                </span>
              </div>
              <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3 font-bold">
                <Chip size="lg" variant="solid" color="default">
                  Start: {answerKeyRange.start}
                </Chip>
                <span className="text-gray-400">→</span>
                <Chip size="lg" variant="solid" color="default">
                  End: {answerKeyRange.end}
                </Chip>
              </div>
            </div>
          )}

          {/* User Response */}
          <div className="bg-white dark:bg-gray-800 border-2 border-blue-300 dark:border-blue-700 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <span className="text-blue-600 text-xs font-bold">✎</span>
              </div>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider">
                User Response
              </span>
            </div>
            {userResponse?.start !== undefined &&
            userResponse?.end !== undefined ? (
              <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3 font-bold">
                <Chip size="lg" variant="solid" color="default">
                  Start: {userResponse.start}
                </Chip>
                <span className="text-gray-400">→</span>
                <Chip size="lg" variant="solid" color="default">
                  End: {userResponse.end}
                </Chip>
              </div>
            ) : (
              <Chip size="sm" variant="flat" color="default" className="italic">
                No answer
              </Chip>
            )}
          </div>
        </div>
      );
    };

    const renderChoiceContent = () => {
      const hasUserResponse = userSelectedIndices.size > 0;
      const userResponse = resp.response as AnswerKeyPairValueType;

      return (
        <div className="space-y-4">
          {/* All Options with Correct Answer & User Selection */}
          <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Options
              </span>
              {question.type === QuestionType.CheckBox && (
                <Chip size="sm" variant="flat" color="secondary">
                  Multiple Select
                </Chip>
              )}
            </div>
            <div className="space-y-2">
              {choiceOptions.map((option, idx) => {
                const optionIdx = option.idx ?? idx;
                const isUserSelected = userSelectedIndices.has(optionIdx);
                const isCorrectAnswer = correctAnswerIndices.has(optionIdx);

                return (
                  <div
                    key={`option-${question._id}-${idx}`}
                    className={`flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-lg border-2 transition-all ${
                      isUserSelected && isCorrectAnswer
                        ? "bg-green-50 dark:bg-green-900/20 border-green-400"
                        : isUserSelected && !isCorrectAnswer && isQuizForm
                          ? "bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700"
                          : isCorrectAnswer && isQuizForm
                            ? "bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700 border-dashed"
                            : isUserSelected
                              ? "bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-700"
                              : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <div
                        className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                          isUserSelected
                            ? "bg-blue-500 text-white"
                            : "bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {optionIdx + 1}
                      </div>
                      <span
                        className={`font-medium break-words min-w-0 ${
                          isUserSelected ? "text-gray-900 dark:text-gray-100" : "text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {option.content}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-end items-center gap-1 sm:gap-2 shrink-0">
                      {isQuizForm && isCorrectAnswer && (
                        <Chip
                          size="sm"
                          variant="flat"
                          color="success"
                          startContent={<span>✓</span>}
                        >
                          Correct
                        </Chip>
                      )}
                      {isUserSelected && (
                        <Chip
                          size="sm"
                          variant="flat"
                          color={
                            isQuizForm
                              ? isCorrectAnswer
                                ? "success"
                                : "danger"
                              : "primary"
                          }
                          startContent={<span>👤</span>}
                        >
                          Selected
                        </Chip>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* User Response Summary */}
          <div className="bg-white dark:bg-gray-800 border-2 border-blue-300 dark:border-blue-700 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <span className="text-blue-600 text-xs font-bold">✎</span>
              </div>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider">
                User Response
              </span>
            </div>
            {hasUserResponse ? (
              <div className="flex flex-wrap gap-2">
                {Array.isArray(userResponse?.val)
                  ? userResponse.val.map((val, idx) => {
                      const selectedKey = Array.isArray(userResponse.key)
                        ? userResponse.key[idx]
                        : userResponse.key;
                      const isCorrect =
                        isQuizForm && correctAnswerIndices.has(selectedKey);
                      const isWrong =
                        isQuizForm && !correctAnswerIndices.has(selectedKey);

                      return (
                        <Chip
                          key={idx}
                          size="md"
                          variant={isQuizForm ? "flat" : "bordered"}
                          color={
                            isQuizForm
                              ? isCorrect
                                ? "success"
                                : isWrong
                                  ? "danger"
                                  : "primary"
                              : "primary"
                          }
                          classNames={WRAPPING_CHIP}
                          startContent={
                            isQuizForm ? (
                              isCorrect ? (
                                <span>✓</span>
                              ) : (
                                <span>✗</span>
                              )
                            ) : undefined
                          }
                        >
                          {val}
                        </Chip>
                      );
                    })
                  : (() => {
                      const selectedKey = userResponse?.key as number;
                      const isCorrect =
                        isQuizForm && correctAnswerIndices.has(selectedKey);
                      const isWrong =
                        isQuizForm && !correctAnswerIndices.has(selectedKey);

                      return (
                        <Chip
                          size="md"
                          variant={isQuizForm ? "flat" : "bordered"}
                          color={
                            isQuizForm
                              ? isCorrect
                                ? "success"
                                : isWrong
                                  ? "danger"
                                  : "primary"
                              : "primary"
                          }
                          classNames={WRAPPING_CHIP}
                          startContent={
                            isQuizForm ? (
                              isCorrect ? (
                                <span>✓</span>
                              ) : (
                                <span>✗</span>
                              )
                            ) : undefined
                          }
                        >
                          {userResponse?.val}
                        </Chip>
                      );
                    })()}
              </div>
            ) : (
              <Chip size="sm" variant="flat" color="default" className="italic">
                No answer
              </Chip>
            )}
          </div>

          {isQuizForm &&
            correctAnswerIndices.size > 0 &&
            (() => {
              const userKeys = Array.isArray(
                (resp.response as AnswerKeyPairValueType)?.key,
              )
                ? ((resp.response as AnswerKeyPairValueType).key as number[])
                : [
                    (resp.response as AnswerKeyPairValueType)?.key as number,
                  ].filter(Boolean);

              const hasWrongAnswer =
                userKeys.length === 0 ||
                userKeys.some((k) => !correctAnswerIndices.has(k)) ||
                [...correctAnswerIndices].some((k) => !userKeys.includes(k));

              if (!hasWrongAnswer) return null;

              const correctOptions = choiceOptions.filter((opt) =>
                correctAnswerIndices.has(opt.idx ?? choiceOptions.indexOf(opt)),
              );

              return (
                <div className=" bg-green-50 dark:bg-green-900/20 border-2 border-green-400 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full bg-green-200 dark:bg-green-800/40 flex items-center justify-center">
                      <span className="text-green-700 dark:text-green-300 text-xs font-bold">
                        ✓
                      </span>
                    </div>
                    <span className="text-sm font-bold text-green-800 dark:text-green-200 uppercase tracking-wider">
                      Correct Answer
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {correctOptions.map((opt, idx) => (
                      <Chip
                        key={idx}
                        size="md"
                        variant="flat"
                        color="success"
                        classNames={WRAPPING_CHIP}
                        startContent={<span>✓</span>}
                      >
                        {opt.content}
                      </Chip>
                    ))}
                  </div>
                </div>
              );
            })()}
        </div>
      );
    };

    const renderResponseValue = (value: ResponseValueType) => {
      if (!value) return null;

      if (Array.isArray(value)) {
        return (
          <div className="flex flex-col gap-2">
            {value.map((item) => {
              const val = item as AnswerKeyPairValueType;
              return (
                <Chip
                  size="md"
                  key={val.key as never}
                  variant="flat"
                  color="primary"
                  className="font-bold text-black dark:text-white"
                >
                  {val.val}
                </Chip>
              );
            })}
          </div>
        );
      }

      if (typeof value === "string") {
        return <span className="font-medium">{value}</span>;
      }

      return null;
    };

    const renderAnswerKey = (
      answerData:
        | AnswerKey
        | AnswerKeyPairValueType[]
        | AnswerKeyPairValueType
        | undefined,
    ): React.ReactNode => {
      if (!answerData) return null;

      if (typeof answerData === "object" && "answer" in answerData) {
        const answerKey = answerData as AnswerKey;
        const answer = answerKey.answer;

        if (Array.isArray(answer)) {
          return (
            <div className="flex flex-wrap gap-2">
              {answer.map((idx, i) => (
                <Chip key={i} size="md" variant="flat" color="success">
                  Option {idx + 1}
                </Chip>
              ))}
            </div>
          );
        }

        if (typeof answer === "string" || typeof answer === "number") {
          return (
            <Chip
              size="md"
              variant="solid"
              color="default"
              className="font-bold"
            >
              {String(answer)}
            </Chip>
          );
        }
      }

      if (Array.isArray(answerData)) {
        return (
          <div className="flex flex-wrap gap-2">
            {answerData.map((item, idx) => {
              const pair = item as AnswerKeyPairValueType;
              return (
                <Chip
                  key={idx}
                  size="md"
                  variant="flat"
                  color="success"
                  classNames={WRAPPING_CHIP}
                >
                  {Array.isArray(pair.val) ? pair.val.join(", ") : pair.val}
                </Chip>
              );
            })}
          </div>
        );
      }

      if (
        typeof answerData === "object" &&
        "key" in answerData &&
        "val" in answerData
      ) {
        const pair = answerData as AnswerKeyPairValueType;
        if (Array.isArray(pair.val)) {
          return (
            <div className="flex flex-wrap gap-2">
              {pair.val.map((val, idx) => (
                <Chip
                  key={idx}
                  size="md"
                  variant="flat"
                  color="success"
                  classNames={WRAPPING_CHIP}
                >
                  {val}
                </Chip>
              ))}
            </div>
          );
        }
        return (
          <Chip
            size="md"
            variant="flat"
            color="success"
            classNames={WRAPPING_CHIP}
          >
            {pair.val}
          </Chip>
        );
      }

      return (
        <span className="font-medium text-green-900 dark:text-green-200">{String(answerData)}</span>
      );
    };

    const renderOtherContent = () => {
      const hasAnswerKey =
        question.answer !== undefined && question.answer !== null;

      return (
        <div className="space-y-4">
          {isQuizForm && hasAnswerKey && (
            <div className=" bg-green-50 dark:bg-green-900/20 border-2 border-green-400 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-full bg-green-200 dark:bg-green-800/40 flex items-center justify-center">
                  <span className="text-green-700 dark:text-green-300 text-xs font-bold">✓</span>
                </div>
                <span className="text-sm font-bold text-green-800 dark:text-green-200 uppercase tracking-wider">
                  Answer Key
                </span>
              </div>
              <div className="text-green-900 dark:text-green-200 font-medium break-words min-w-0">
                {renderAnswerKey(question.answer)}
              </div>
            </div>
          )}

          {/* User Response */}
          <div className="bg-white dark:bg-gray-800 border-2 border-blue-300 dark:border-blue-700 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <span className="text-blue-600 text-xs font-bold">✎</span>
              </div>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider">
                User Response
              </span>
            </div>
            <div className="text-gray-900 dark:text-gray-100 break-words min-w-0">
              {renderResponseValue(resp.response) || (
                <Chip
                  size="sm"
                  variant="flat"
                  color="default"
                  className="italic"
                >
                  No answer
                </Chip>
              )}
            </div>
          </div>
        </div>
      );
    };

    const renderMainContent = () => {
      if (questionTypeInfo.isRange) {
        return renderRangeContent();
      }
      if (questionTypeInfo.isChoice) {
        return renderChoiceContent();
      }
      return renderOtherContent();
    };

    // Text type question
    if (isTextType) {
      return (
        <Card className="shadow-md hover:shadow-lg transition-shadow duration-200">
          <div className="p-4 sm:p-8">
            <div className="space-y-4 sm:space-y-6">
              {/* Question Header */}
              <div className="flex items-center gap-3 flex-wrap">
                {question.qIdx && !question.parentcontent ? (
                  <Chip
                    size="md"
                    color="secondary"
                    variant="flat"
                    className="font-semibold"
                  >
                    Q{question.qIdx}
                  </Chip>
                ) : (
                  <ConditionalIndicator
                    question={question}
                    questions={allQuestions}
                  />
                )}
                <Chip
                  size="md"
                  color="primary"
                  className="dark:text-white"
                  variant="bordered"
                >
                  Text Display
                </Chip>
              </div>

              {/* Question Title - Larger display */}
              {question?.title && (
                <div className=" bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 sm:p-6 border-l-4 border-primary">
                  <div className="text-base sm:text-lg break-words min-w-0">
                    <StyledTiptap
                      value={question.title as never}
                      readonly
                      variant="question"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
      );
    }

    return (
      <Card className="shadow-lg hover:shadow-2xl transition-all duration-300 border-2 border-gray-200 dark:border-gray-700 hover:border-blue-300 bg-white dark:bg-gray-800">
        {question.parentcontent && (
          <div className="w-full h-fit p-3 dark:text-black">
            <ConditionalIndicator
              question={question}
              questions={allQuestions}
            />
          </div>
        )}
        <div className="p-4 sm:p-8">
          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 md:gap-6">
            <div className="flex-1 min-w-0 w-full space-y-4 sm:space-y-6">
              {/* Question Header */}
              <div className="flex items-center gap-3 flex-wrap">
                <Chip
                  size="lg"
                  color="secondary"
                  variant="flat"
                  className="font-bold text-sm sm:text-base px-3 sm:px-5 py-2 shadow-sm"
                >
                  Q{question.questionId}
                </Chip>

                <Chip
                  size="md"
                  color="primary"
                  variant="bordered"
                  className="font-semibold shadow-sm"
                >
                  {question?.type || "Unknown"}
                </Chip>
                {isQuizForm && question.score && isAutoScore ? (
                  <Chip
                    size="md"
                    color={"success"}
                    variant="flat"
                    className="font-semibold shadow-sm"
                  >
                    Auto-Scored
                  </Chip>
                ) : (
                  <></>
                )}
              </div>

              {/* Question Title */}
              {question?.title && (
                <div className=" bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 sm:p-6 border-l-4 border-blue-600 shadow-sm">
                  <div className="text-base font-medium text-gray-800 dark:text-gray-100 break-words min-w-0">
                    <StyledTiptap
                      value={question.title as never}
                      readonly
                      variant="question"
                    />
                  </div>
                </div>
              )}

              {renderMainContent()}
            </div>

            {isQuizForm ? (
              <div className="flex flex-col items-stretch md:items-end gap-3 w-full md:w-auto md:min-w-[160px] empty:hidden">
                {!canScore ? (
                  <div className=" bg-purple-100 dark:bg-purple-900/30 rounded-2xl px-4 py-3 sm:px-6 sm:py-5 text-center border-2 border-purple-300 dark:border-purple-700 shadow-lg hover:shadow-xl transition-all duration-200">
                    <div className="text-3xl sm:text-4xl font-extrabold text-purple-600">
                      {resp.splitScore ?? resp.score ?? 0}
                    </div>
                    <div className="text-base text-purple-700 dark:text-purple-300 font-bold mt-1">
                      / {resp.splitMaxScore ?? (question?.score || 0)}
                    </div>
                    <div className="text-xs text-purple-600 uppercase tracking-widest mt-2 font-semibold">
                      Points
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <></>
            )}
          </div>

          {question.score &&
          onScoreUpdate &&
          responseId &&
          question._id &&
          !isResponseEmpty(resp.response, resp.question.type) ? (
            <div className="mt-5 pt-4 sm:mt-8 sm:pt-6 border-t-2 border-dashed border-gray-300 dark:border-gray-600">
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 sm:p-6 shadow-inner">
                {resp.splitMaxScore !== undefined && (
                  <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
                    Counts for {resp.splitScore ?? 0} of {resp.splitMaxScore} pts in the total. The
                    follow-up questions hold the other points.
                  </p>
                )}
                <ScoreModeInput
                  maxScore={question?.score || 0}
                  initialScore={resp.score || 0}
                  initialComment={resp.comment}
                  onScoreChange={({ score, comment }) => {
                    onScoreUpdate(question._id as string, score, comment);
                  }}
                />
              </div>
            </div>
          ) : (
            <></>
          )}
        </div>
      </Card>
    );
  },
);

ResponseItem.displayName = "ResponseItem";

export default ResponseItem;
