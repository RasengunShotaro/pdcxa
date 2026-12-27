import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { AcceptInvitationResult } from "../invitation";
import { SignupForm } from "./signup-form";

const meta: Meta<typeof SignupForm> = {
  title: "登録/SignupForm",
  component: SignupForm,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    email: "hanako@example.com",
    onSubmit: fn(async (): Promise<AcceptInvitationResult> => ({ ok: true })),
  },
};

export default meta;

type Story = StoryObj<typeof SignupForm>;

interface FillInput {
  readonly canvasElement: HTMLElement;
  readonly userName?: string;
}

const fillAndSubmit = async ({
  canvasElement,
  userName = "hanako",
}: FillInput) => {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByLabelText("表示名（前）"), "花子");
  await userEvent.type(canvas.getByLabelText("表示名（後）"), "山田");
  await userEvent.type(canvas.getByLabelText("ID"), userName);
  await userEvent.click(canvas.getByRole("button", { name: "登録する" }));
};

export const Initial: Story = {
  name: "招待されたアドレスは見せるだけで、書き換えられない",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("hanako@example.com")).toBeVisible();
    await expect(
      canvas.queryByDisplayValue("hanako@example.com"),
    ).not.toBeInTheDocument();
    await expect(canvas.getAllByRole("textbox")).toHaveLength(3);
  },
};

export const SubmitSuccess: Story = {
  name: "入力した表示名とIDで登録し、終わったことをボタンで伝える",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit({ canvasElement });

    await expect(
      await canvas.findByRole("button", { name: "登録しました" }),
    ).toBeDisabled();
    await expect(args.onSubmit).toHaveBeenCalledWith({
      firstName: "花子",
      lastName: "山田",
      userName: "hanako",
    });
  },
};

export const Submitting: Story = {
  name: "登録しているあいだはボタンを押せず、二重に登録しない",
  args: {
    onSubmit: fn(() => new Promise<AcceptInvitationResult>(() => {})),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit({ canvasElement });

    const button = await canvas.findByRole("button", {
      name: "登録しています",
    });
    await expect(button).toBeDisabled();
    await userEvent.type(canvas.getByLabelText("ID"), "{Enter}");
    await expect(args.onSubmit).toHaveBeenCalledTimes(1);
  },
};

export const LiveRules: Story = {
  name: "IDの入力中に、使える文字と長さを満たしたかを示す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const userName = canvas.getByLabelText("ID");

    await userEvent.type(userName, "ta.");
    await expect(
      canvas.getByText("半角英数字と「-」「_」").closest("li"),
    ).toHaveTextContent("使えない文字があります");

    await userEvent.clear(userName);
    await userEvent.type(userName, "taro");
    await expect(
      canvas.getByText("半角英数字と「-」「_」").closest("li"),
    ).toHaveTextContent("満たしています");
    await expect(canvas.getByText("4〜64文字").closest("li")).toHaveTextContent(
      "満たしています",
    );
  },
};

export const InvalidInput: Story = {
  name: "規則に合わないIDは、送る前にIDの欄で断る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit({ canvasElement, userName: "abc" });

    await expect(
      await canvas.findByText(
        "IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください",
      ),
    ).toBeVisible();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const UserNameTaken: Story = {
  name: "使われているIDは、IDの欄で別のものを求める",
  args: { onSubmit: async () => ({ ok: false, reason: "userNameTaken" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit({ canvasElement });

    await waitFor(() =>
      expect(canvas.getByLabelText("ID")).toHaveAccessibleDescription(
        /このIDは既に使われています。別のIDを入力してください。/,
      ),
    );
    await expect(canvas.getByLabelText("ID")).toHaveFocus();
  },
};

export const InvalidProfile: Story = {
  name: "登録先に規則違反と言われたら、IDの欄で規則を伝える",
  args: { onSubmit: async () => ({ ok: false, reason: "invalidProfile" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit({ canvasElement });

    await waitFor(() =>
      expect(canvas.getByLabelText("ID")).toHaveAccessibleDescription(
        /IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください/,
      ),
    );
  },
};

export const Offline: Story = {
  name: "通信できないときは接続の確認を促し、入力を残す",
  args: { onSubmit: async () => ({ ok: false, reason: "offline" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit({ canvasElement });

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
    );
    await expect(canvas.getByLabelText("ID")).toHaveValue("hanako");
    await expect(
      canvas.getByRole("button", { name: "登録する" }),
    ).toBeEnabled();
  },
};

export const UnknownFailure: Story = {
  name: "原因が分からない失敗は、時間をおいた再試行を促す",
  args: { onSubmit: async () => ({ ok: false, reason: "unknown" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit({ canvasElement });

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "登録に失敗しました。時間をおいて再試行してください。",
    );
  },
};
