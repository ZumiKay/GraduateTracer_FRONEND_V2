import { act, fireEvent, screen } from "@testing-library/react";
import RespondentForm from "../component/Response/RespondentForm";
import ApiRequest from "../hooks/APIHook/ApiHook";
import { FormTypeEnum, QuestionType } from "../types/Form.types";
import { renderWithMockedSession } from "./__mocks__/helper";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

jest.mock("react-redux", () => ({
  ...jest.requireActual("react-redux"),
  useDispatch: () => jest.fn(),
}));
jest.mock("@heroui/ripple", () => ({
  Ripple: () => null,
  useRipple: () => ({ ripples: [], onClear: jest.fn(), onPress: jest.fn() }),
}));
jest.mock("../component/Response/components/QuestionRenderer", () => ({
  QuestionRenderer: ({
    question,
    onAnswer,
  }: {
    question: { _id: string };
    onAnswer: (id: string, answer: { answer: string }) => void;
  }) => (
    <button onClick={() => onAnswer(question._id, { answer: "my answer" })}>
      answer {question._id}
    </button>
  ),
}));

const renderForm = () => {
  const props = {
    data: {
      isFetching: false,
      handlePage: jest.fn(),
      goToPage: jest.fn(),
      currentPage: 1,
      totalPages: 1,
      error: null,
      formState: {
        _id: "form-1",
        title: "Survey",
        type: FormTypeEnum.Normal,
        contents: [
          { _id: "q1", qIdx: 1, questionId: "1", type: QuestionType.ShortAnswer, require: true },
        ],
      },
    },
    formSessionInfo: { respondentEmail: "a@example.com" },
  };
  const client = new QueryClient();
  return renderWithMockedSession(
    () => (
      <QueryClientProvider client={client}>
        <RespondentForm {...(props as never as Parameters<typeof RespondentForm>[0])} />
      </QueryClientProvider>
    ),
    {},
    { checkSession: async () => true, isChecking: false, lastCheckSuccess: null } as never,
  );
};
const submit = () =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Submit form" }));
  });

describe("RespondentForm submit button", () => {
  beforeEach(() => localStorage.clear());

  test("names the required question that is missing, then submits once answered", async () => {
    (ApiRequest as jest.Mock).mockResolvedValue({ success: true, data: { responseId: "r1" } });
    renderForm();

    await submit();
    expect(screen.getByText("Please answer the required questions: Question 1")).toBeTruthy();
    expect(ApiRequest).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("answer q1"));
    await submit();
    expect(ApiRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "response/submit-response/form-1",
        data: expect.objectContaining({
          responseSet: [{ question: "q1", response: "my answer" }],
        }),
      }),
    );
  });
});
