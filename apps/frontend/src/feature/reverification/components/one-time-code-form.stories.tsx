import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ActionFeedback } from "@/components/elements/action-feedback";
import { OneTimeCodeForm } from "./one-time-code-form";

const meta: Meta<typeof OneTimeCodeForm> = {
  title: "本人確認/OneTimeCodeForm",
  component: OneTimeCodeForm,
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-md p-4">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
  args: {
    backLabel: "メールアドレスを変更",
    busyLabel: "変更しています",
    email: "new@example.com",
    feedback: null,
    sentAt: 0,
    submitLabel: "変更する",
    onBack: fn(),
    onResend: fn(async () => undefined),
    onSubmit: fn(async () => "accepted" as const),
  },
};

export default meta;

type Story = StoryObj<typeof OneTimeCodeForm>;

export const SendsWhenFilled: Story = {
  name: "6桁そろうと、ボタンを押さなくても1回だけ送る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("確認コード"), "123456");

    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
    await expect(args.onSubmit).toHaveBeenCalledWith("123456");
  },
};

export const PasteCode: Story = {
  name: "コードを貼り付けて送れる",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByLabelText("確認コード"));
    await userEvent.paste("654321");

    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledWith("654321"));
  },
};

export const PasteWithSpace: Story = {
  name: "空白で区切られたコードを貼り付けても、6桁として受け取る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByLabelText("確認コード"));
    await userEvent.paste("123 456");

    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledWith("123456"));
  },
};

export const RetypeAfterRejected: Story = {
  name: "間違えた後に入れ直し始めても、6桁そろう前に断らない",
  args: { onSubmit: fn(async () => "codeRejected" as const) },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("確認コード");

    await userEvent.type(input, "123456");
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
    await waitFor(() => expect(input).toHaveValue(""));
    await userEvent.type(input, "1");

    await expect(input).toHaveValue("1");
    await expect(canvas.queryByText(/6桁の数字で/)).not.toBeInTheDocument();
  },
};

export const RejectedCode: Story = {
  name: "コードが違うと入力を消して1桁目に戻し、枠の下で理由を伝える",
  args: {
    feedback: (
      <ActionFeedback
        feedback={{
          kind: "error",
          message: "確認コードが正しくありません。もう一度入力してください。",
        }}
      />
    ),
    onSubmit: fn(async () => "codeRejected" as const),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("確認コード");

    await userEvent.type(input, "000000");

    await waitFor(() => expect(input).toHaveValue(""));
    await waitFor(() => expect(input).toHaveFocus());
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "確認コードが正しくありません",
    );
  },
};

export const OtherFailureKeepsCode: Story = {
  name: "コードのせいでない失敗では、入力を残してもう一度送れる",
  args: { onSubmit: fn(async () => "failed" as const) },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("確認コード");

    await userEvent.type(input, "123456");
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
    await userEvent.click(
      await canvas.findByRole("button", { name: "変更する" }),
    );

    await expect(input).toHaveValue("123456");
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(2));
  },
};

export const Submitting: Story = {
  name: "確かめている間は、ボタンの中で待ちを伝えて2度送れなくする",
  args: { onSubmit: () => new Promise<never>(() => undefined) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("確認コード"), "123456");

    await expect(
      await canvas.findByRole("button", { name: "変更しています" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "メールアドレスを変更" }),
    ).toBeDisabled();
  },
};

export const WaitBeforeResend: Story = {
  name: "送った直後は、再送できるまでの残り時間を見せる",
  decorators: [
    (Story, { args }) => {
      const [sentAt] = useState(() => Date.now());
      return <Story args={{ ...args, sentAt }} />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("button", { name: /^再送する（あと\d+秒）$/ }),
    ).toBeDisabled();
  },
};

export const Resend: Story = {
  name: "時間がたつと再送でき、入力途中のコードは消える",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("確認コード");

    await userEvent.type(input, "12");
    await userEvent.click(canvas.getByRole("button", { name: "再送する" }));

    await expect(args.onResend).toHaveBeenCalledOnce();
    await waitFor(() => expect(input).toHaveValue(""));
  },
};
