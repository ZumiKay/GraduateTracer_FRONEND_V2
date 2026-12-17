import { useState, useCallback, useMemo } from "react";
import { Input, Card, Progress } from "@heroui/react";
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/solid";

interface ScoreModeInput {
  maxScore: number;
  onScoreChange: (props: { score: number; comment?: string }) => void;
  initialScore?: number;
  initialComment?: string;
}

export const ScoreModeInput = ({
  maxScore,
  onScoreChange,
  initialScore = 0,
  initialComment = "",
}: ScoreModeInput) => {
  const [score, setScore] = useState<string>(initialScore.toString());
  const localScore = useMemo(
    () => (isNaN(Number(score)) ? 0 : Number(score)),
    [score],
  );
  const [comment, setComment] = useState<string>(initialComment);
  const [hasChanged, setHasChanged] = useState(false);
  const [error, setError] = useState<string>("");

  // Calculate score percentage
  const scorePercentage = (localScore / maxScore) * 100;

  // Determine score status
  const getScoreStatus = () => {
    if (localScore === 0) return "neutral";
    if (localScore >= maxScore * 0.8) return "success";
    if (localScore >= maxScore * 0.5) return "warning";
    return "error";
  };

  const scoreStatus = getScoreStatus();

  // Validate score input
  const validateScore = useCallback(
    (value: number): boolean => {
      if (isNaN(value) || value === null) {
        setError("Invalid score");
        return false;
      }
      if (value < 0) {
        setError("Score cannot be negative");
        return false;
      }
      if (value > maxScore) {
        setError(`Score cannot exceed ${maxScore}`);
        return false;
      }
      setError("");
      return true;
    },
    [maxScore],
  );

  // Handle score change
  const handleScoreChange = useCallback(
    (value: string) => {
      const numValue = value === "" ? 0 : Number(value);

      if (validateScore(numValue)) {
        setScore(value);
        setHasChanged(true);
      }
    },
    [validateScore],
  );

  // Handle comment change
  const handleCommentChange = useCallback((value: string) => {
    setComment(value);
    setHasChanged(true);
  }, []);

  // Submit changes
  const handleSubmit = useCallback(() => {
    if (validateScore(localScore)) {
      onScoreChange({
        score: localScore,
        comment: comment || undefined,
      });
      setHasChanged(false);
    }
  }, [validateScore, localScore, onScoreChange, comment]);

  // Handle blur with conditions
  const handleInputBlur = useCallback(() => {
    const isValid = !error && validateScore(localScore);

    if (isValid && hasChanged) {
      handleSubmit();
    }
  }, [localScore, error, validateScore, hasChanged, handleSubmit]);

  // Get color based on status
  const getColorClass = () => {
    switch (scoreStatus) {
      case "success":
        return "text-green-600";
      case "warning":
        return "text-amber-600";
      case "error":
        return "text-red-600";
      default:
        return "text-gray-600 dark:text-gray-400";
    }
  };

  //Get color for progress bar
  const getProgressColor = () => {
    switch (scoreStatus) {
      case "success":
        return "success";
      case "warning":
        return "warning";
      case "error":
        return "danger";
      default:
        return "default";
    }
  };

  return (
    <Card className="w-full p-4 sm:p-8 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-800 shadow-lg hover:shadow-xl transition-all duration-300">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-gray-100 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
              <span className="text-white text-sm">★</span>
            </div>
            Score Entry
          </h3>
          {scoreStatus === "success" && Number(score) > 0 && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-900/20 px-3 py-1.5 rounded-full">
              <CheckCircleIcon className="w-6 h-6" />
              <span className="text-base font-bold">Excellent!</span>
            </div>
          )}
        </div>

        {/* Score Input Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-base font-bold text-slate-800 dark:text-gray-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 text-xs">
                🎯
              </span>
              Score
            </label>
            <span className="text-xs text-slate-500 bg-slate-100 dark:bg-gray-700 px-2 py-1 rounded">
              Press Tab to move to feedback
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <Input
              aria-label="score input"
              type="number"
              value={score}
              onValueChange={handleScoreChange}
              startContent=""
              endContent=""
              onBlur={handleInputBlur}
              placeholder="0"
              min="0"
              max={maxScore}
              className="flex-1 min-w-0"
              size="lg"
              classNames={{
                input: "text-3xl font-black text-center text-blue-700 dark:text-blue-300",
                inputWrapper:
                  "border-3 border-blue-300 dark:border-blue-700 shadow-md hover:border-blue-400 transition-colors h-20",
              }}
              isInvalid={!!error}
              errorMessage={error}
            />
            <div className="flex flex-col items-center gap-2 sm:min-w-[120px]">
              <div className="text-3xl sm:text-5xl font-black text-slate-300">/</div>
            </div>
            <div className="flex flex-col items-center justify-center bg-purple-100 dark:bg-purple-900/30 rounded-2xl px-3 py-2 sm:px-6 sm:py-4 min-w-[72px] sm:min-w-[120px] border-3 border-purple-200 dark:border-purple-800 shadow-md">
              <div className="text-2xl sm:text-4xl font-black text-purple-700 dark:text-purple-300">
                {maxScore}
              </div>
              <div className="text-xs text-purple-600 font-bold uppercase tracking-wide mt-1">
                Max
              </div>
            </div>
          </div>

          {/* Large Percentage Display */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-3 sm:p-5 border-2 border-slate-200 dark:border-gray-700 shadow-inner">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-slate-700 dark:text-gray-300">Progress</span>
              <div className={`text-3xl font-black ${getColorClass()}`}>
                {scorePercentage.toFixed(0)}%
              </div>
            </div>

            {/* Progress Bar */}
            <Progress
              value={Math.min(scorePercentage, 100)}
              color={getProgressColor()}
              size="lg"
              className="h-4"
              classNames={{
                track: "bg-slate-200 dark:bg-gray-600",
                indicator: "shadow-md",
              }}
            />

            {/* Score Status Text */}
            <div className="text-sm text-slate-600 dark:text-gray-400 text-center font-medium mt-3">
              {localScore === 0
                ? "✏️ Enter a score to get started"
                : localScore === maxScore
                  ? "🎉 Perfect score achieved!"
                  : `${score} out of ${maxScore} points (${
                      scorePercentage >= 80
                        ? "👍 Great!"
                        : scorePercentage >= 50
                          ? "👌 Good!"
                          : "👊 Keep going!"
                    })`}
            </div>
          </div>
        </div>

        {/* Comment Section */}
        <div className="space-y-3">
          <label className="text-base font-bold text-slate-800 dark:text-gray-100 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 text-xs">
              💬
            </span>
            Feedback{" "}
            <span className="text-xs font-normal text-slate-500">
              (Optional)
            </span>
          </label>
          <Input
            type="text"
            value={comment}
            onValueChange={handleCommentChange}
            aria-label="Comment"
            placeholder="Add helpful feedback"
            onBlur={handleInputBlur}
            size="lg"
            className="w-full"
            classNames={{
              input: "text-base",
              inputWrapper:
                "border-2 border-slate-300 dark:border-gray-600 shadow-sm hover:border-blue-300 transition-colors",
            }}
            maxLength={500}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              💡 Tip: Provide constructive feedback to help improve
            </span>
            <span
              className={`text-xs font-medium ${
                comment.length > 450 ? "text-orange-600" : "text-slate-500"
              }`}
            >
              {comment.length}/500
            </span>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-700 rounded-xl shadow-sm">
            <ExclamationCircleIcon className="w-6 h-6 text-red-600 flex-shrink-0" />
            <span className="text-base font-medium text-red-700 dark:text-red-300">{error}</span>
          </div>
        )}
      </div>
    </Card>
  );
};
