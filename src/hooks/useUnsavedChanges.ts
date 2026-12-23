import { useCallback, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { setallquestion } from "../redux/formstore";
import { setopenmodal } from "../redux/openmodal";
import { checkUnsavedQuestions } from "../utils/formValidation";

export const UNSAVED_CHANGES_MESSAGE =
  "You have unsaved changes. If you leave now, they will be lost. Press Save first to keep them.";

/**
 * True when the form is in manual-save mode (autosave off) and the questions
 * on the current page differ from the last saved copy. In autosave mode the
 * changes are saved for the user, so there is nothing to warn about.
 */
export const useHasUnsavedChanges = (): boolean => {
  const isManualSave = useSelector(
    (root: RootState) => !!root.allform.formstate._id && !root.allform.formstate.setting?.autosave,
  );
  const allQuestion = useSelector((root: RootState) => root.allform.allquestion);
  const prevAllQuestion = useSelector((root: RootState) => root.allform.prevAllQuestion);

  return useMemo(() => {
    if (!isManualSave) return false;
    // A deleted question only shows up as a shorter list
    if (allQuestion.length !== prevAllQuestion.length) return true;
    return checkUnsavedQuestions(allQuestion, prevAllQuestion);
  }, [isManualSave, allQuestion, prevAllQuestion]);
};

/**
 * Shows the browser's own "Leave site?" prompt on reload, tab close or
 * leaving for another site while there are unsaved changes.
 */
export const useWarnBeforeUnload = (active: boolean) => {
  useEffect(() => {
    if (!active) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Older browsers only show the prompt when returnValue is set
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [active]);
};

/**
 * Returns a guard for in-app navigation: it runs `proceed` straight away when
 * nothing is unsaved, otherwise it asks first. Choosing to leave drops the
 * unsaved edits (back to the last saved copy) before running `proceed`, so
 * the warning doesn't follow the user to the next screen.
 */
export const useConfirmDiscardChanges = () => {
  const dispatch = useDispatch();
  const hasUnsavedChanges = useHasUnsavedChanges();
  const prevAllQuestion = useSelector((root: RootState) => root.allform.prevAllQuestion);

  return useCallback(
    (proceed: () => void) => {
      if (!hasUnsavedChanges) {
        proceed();
        return;
      }
      dispatch(
        setopenmodal({
          state: "confirm",
          value: {
            open: true,
            data: {
              question: UNSAVED_CHANGES_MESSAGE,
              btn: { agree: "Leave without saving", disagree: "Stay" },
              onAgree: () => {
                dispatch(setallquestion(prevAllQuestion));
                proceed();
              },
            },
          },
        }),
      );
    },
    [hasUnsavedChanges, prevAllQuestion, dispatch],
  );
};
