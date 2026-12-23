import { renderHook, act } from "@testing-library/react";
import * as ReactRedux from "react-redux";
import {
  useConfirmDiscardChanges,
  useHasUnsavedChanges,
  useWarnBeforeUnload,
} from "../hooks/useUnsavedChanges";
import { ContentType, QuestionType } from "../types/Form.types";

jest.mock("react-redux", () => ({
  useSelector: jest.fn(),
  useDispatch: jest.fn(),
}));

const q = (id: string | undefined, overrides: Partial<ContentType> = {}): ContentType =>
  ({
    _id: id,
    type: QuestionType.Text,
    formId: "form-1",
    qIdx: 0,
    page: 1,
    title: { type: "doc", content: [] },
    ...overrides,
  }) as ContentType;

type FormSlice = {
  allquestion: ContentType[];
  prevAllQuestion: ContentType[];
  formstate: { _id?: string; setting?: { autosave?: boolean } };
};

describe("useUnsavedChanges", () => {
  const saved = [q("a"), q("b", { qIdx: 1 })];
  const dispatch = jest.fn();

  const mockState = (state: Partial<FormSlice> = {}) => {
    const allform: FormSlice = {
      allquestion: saved,
      prevAllQuestion: saved,
      formstate: { _id: "form-1", setting: { autosave: false } },
      ...state,
    };
    (ReactRedux.useSelector as unknown as jest.Mock).mockImplementation(
      (selector: (s: { allform: FormSlice }) => unknown) => selector({ allform }),
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (ReactRedux.useDispatch as unknown as jest.Mock).mockReturnValue(dispatch);
  });

  describe("useHasUnsavedChanges", () => {
    const has = (state: Partial<FormSlice>) => {
      mockState(state);
      return renderHook(() => useHasUnsavedChanges()).result.current;
    };

    it("is false when nothing changed", () => {
      expect(has({})).toBe(false);
    });

    it("is true for an edited, added or deleted question in manual-save mode", () => {
      expect(has({ allquestion: [q("a", { require: true }), saved[1]] })).toBe(true);
      expect(has({ allquestion: [...saved, q(undefined, { qIdx: 2 })] })).toBe(true);
      expect(has({ allquestion: [saved[0]] })).toBe(true);
    });

    it("ignores fields that are only for display, such as validation issues", () => {
      const withIssues = saved.map((s) => ({ ...s, validationIssues: [] }) as ContentType);
      expect(has({ allquestion: withIssues })).toBe(false);
    });

    it("is false in autosave mode and before a form has loaded", () => {
      const edited = [q("a", { require: true }), saved[1]];
      expect(
        has({ allquestion: edited, formstate: { _id: "form-1", setting: { autosave: true } } }),
      ).toBe(false);
      expect(has({ allquestion: edited, formstate: {} })).toBe(false);
    });
  });

  describe("useConfirmDiscardChanges", () => {
    it("proceeds straight away when nothing is unsaved", () => {
      mockState();
      const proceed = jest.fn();
      const confirm = renderHook(() => useConfirmDiscardChanges()).result.current;
      confirm(proceed);
      expect(proceed).toHaveBeenCalledTimes(1);
      expect(dispatch).not.toHaveBeenCalled();
    });

    it("asks first, and on leave restores the saved questions before proceeding", () => {
      mockState({ allquestion: [q("a", { require: true }), saved[1]] });
      const proceed = jest.fn();
      const confirm = renderHook(() => useConfirmDiscardChanges()).result.current;
      confirm(proceed);

      expect(proceed).not.toHaveBeenCalled();
      const modal = dispatch.mock.calls[0][0];
      expect(modal.payload.state).toBe("confirm");
      expect(modal.payload.value.data.btn).toEqual({
        agree: "Leave without saving",
        disagree: "Stay",
      });

      act(() => modal.payload.value.data.onAgree());
      expect(dispatch.mock.calls[1][0].payload).toBe(saved);
      expect(proceed).toHaveBeenCalledTimes(1);
    });
  });

  describe("useWarnBeforeUnload", () => {
    const fireUnload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    it("blocks unload only while active", () => {
      const { rerender, unmount } = renderHook(({ active }) => useWarnBeforeUnload(active), {
        initialProps: { active: true },
      });
      expect(fireUnload()).toBe(true);

      rerender({ active: false });
      expect(fireUnload()).toBe(false);

      rerender({ active: true });
      unmount();
      expect(fireUnload()).toBe(false);
    });
  });
});
