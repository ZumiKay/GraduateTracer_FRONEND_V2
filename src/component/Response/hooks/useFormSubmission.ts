import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import ApiRequest, {
  ApiRequestReturnType,
} from "../../../hooks/APIHook/ApiHook";
import { ErrorToast } from "../../Modal/AlertModal";
import { FormResponse } from "./useFormResponses";
import { ContentType, FormTypeEnum } from "../../../types/Form.types";
import { collectAnswers, findMissingRequired } from "../utils/submissionValidation";
import {
  RespondentInfoType,
  SaveProgressType,
  SubmittionProcessionReturnType,
} from "../Response.type";
import { deleteFormLocalStorage } from "../../../helperFunc";

/**
 * Converts seconds to a human-readable duration string (e.g., "1d 2h 30mn")
 */

interface UseFormSubmissionProps {
  formId?: string;
  formType?: FormTypeEnum;
  progressStorageKey: string | null;
  questions: ContentType[];
  responses: FormResponse[];
  checkIfQuestionShouldShow: (
    question: ContentType,
    responses: FormResponse[],
  ) => boolean;
  respondentInfo: RespondentInfoType;
  clearProgressState: () => void;
}

export const useFormSubmission = ({
  formId,
  progressStorageKey,
  questions,
  responses,
  checkIfQuestionShouldShow,
  respondentInfo,
  clearProgressState,
}: UseFormSubmissionProps) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submissionResult, setSubmissionResult] =
    useState<SubmittionProcessionReturnType | null>(null);

  const handleSubmit = useCallback(async () => {
    if (!formId || !progressStorageKey) {
      ErrorToast({
        toastid: "SubmitError",
        title: "Failed",
        content: "Missing Parameter",
      });
      return;
    }

    // Progress saved on this device. Unreadable data only loses the saved
    // copy, the answers on screen are still sent.
    let savedProgress: SaveProgressType | undefined;
    try {
      const savedData = localStorage.getItem(progressStorageKey);
      if (savedData) savedProgress = JSON.parse(savedData) as SaveProgressType;
    } catch (error) {
      console.error("Failed to read saved progress:", error);
    }

    const answers = collectAnswers(
      savedProgress?.responses ?? [],
      responses,
      questions,
      checkIfQuestionShouldShow,
    );

    // Required questions on other pages are checked by the server
    const validationError =
      findMissingRequired(
        questions.filter((q) => q._id && checkIfQuestionShouldShow(q, answers)),
        answers,
      ) ??
      (answers.length === 0 ? "Please answer at least one question before submitting" : null);

    if (validationError) {
      setError(validationError);
      return;
    }

    //Time completion tracking
    const startedAt = savedProgress?.startedAt
      ? new Date(savedProgress.startedAt).getTime()
      : undefined;
    const completionTimeSeconds = startedAt
      ? Math.max(0, Math.round((Date.now() - startedAt) / 1000))
      : undefined;

    try {
      setSubmitting(true);
      setError(null);

      const result = (await ApiRequest({
        url: `response/submit-response/${formId}`,
        method: "POST",
        cookie: true,
        data: {
          responseSet: answers,
          respondentEmail: respondentInfo?.respondentEmail,
          respondentName: respondentInfo?.respondentName,
          completionTime: completionTimeSeconds,
          isGuest: respondentInfo.isGuest,
        },
      })) as ApiRequestReturnType;

      if (result.success) {
        if (result.data && typeof result.data === "object") {
          const data = result.data as SubmittionProcessionReturnType;
          setSubmissionResult(data);
        }

        setSuccess(true);
        clearProgressState();
        deleteFormLocalStorage({
          formId,
          userKey: respondentInfo?.respondentEmail,
        });
      } else {
        setError(result.error || "Failed to submit form");
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      setError("Failed to submit form");
    } finally {
      setSubmitting(false);
    }
  }, [
    formId,
    progressStorageKey,
    responses,
    questions,
    checkIfQuestionShouldShow,
    respondentInfo,
    clearProgressState,
  ]);

  return {
    submitting,
    error,
    success,
    setSuccess,
    submissionResult,
    handleSubmit,
  };
};

export const useSendResponseCopy = (
  responseId?: string,
  recipientEmail?: string,
) =>
  useMutation({
    mutationFn: async () => {
      const req = await ApiRequest({
        method: "POST",
        url: "/response/send-card-email",
        data: {
          responseId,
          recipientEmail,
        },
      });

      return req;
    },
  });
