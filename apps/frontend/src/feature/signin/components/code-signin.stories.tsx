import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { CodeSignIn } from "./code-signin";

const meta: Meta<typeof CodeSignIn> = {
  title: "サインイン/CodeSignIn",
  component: CodeSignIn,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-71">
        <Story />
      </div>
    ),
  ],
  args: {
    email: "user@example.com",
    isLeaving: false,
    onChangeEmail: fn(),
    onOpenSupport: fn(),
    onResend: fn(async () => ({ ok: true }) as const),
    onSubmit: fn(async () => ({ ok: true }) as const),
    sentAt: 0,
  },
};

export default meta;

type Story = StoryObj<typeof CodeSignIn>;

export const Resend: Story = {
  name: "30秒を過ぎると、同じアドレスへ再送できる",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "再送する" }));

    await waitFor(() => expect(args.onResend).toHaveBeenCalledOnce());
  },
};

export const ResendTooMany: Story = {
  name: "再送の回数が上限を超えると、時間をおくよう伝える",
  args: { onResend: async () => ({ ok: false, reason: "tooMany" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "再送する" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "操作の回数が多すぎます。時間をおいて再試行してください。",
    );
  },
};

export const Pending: Story = {
  name: "コードを確かめている間は、ボタンの中で待ちを伝える",
  args: { onSubmit: () => new Promise(() => {}) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("確認コード"), "123456");

    await expect(
      await canvas.findByRole("button", { name: "確認しています" }),
    ).toBeDisabled();
  },
};

export const TooManyAttempts: Story = {
  name: "間違えた回数が上限に達すると、再送を促す",
  args: { onSubmit: async () => ({ ok: false, reason: "tooManyAttempts" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("確認コード"), "123456");

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "確認コードの入力回数が上限に達しました。確認コードを再送してください。",
    );
  },
};

export const Offline: Story = {
  name: "通信できないときは、入力したコードを残してやり直せる",
  args: { onSubmit: async () => ({ ok: false, reason: "offline" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("確認コード"), "123456");

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
    );
    await expect(canvas.getByLabelText("確認コード")).toHaveValue("123456");
  },
};

export const Incomplete: Story = {
  name: "6桁そろわないままログインを押すと、送らずに断る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("確認コード"), "123");
    await userEvent.click(canvas.getByRole("button", { name: "ログイン" }));

    await expect(
      await canvas.findByText("確認コードは6桁の数字で入力してください"),
    ).toBeVisible();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const PasteWithSpace: Story = {
  name: "空白で区切られたコードを貼り付けても、6桁として受け取る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByLabelText("確認コード"));
    await userEvent.paste("123 456");

    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
    await expect(args.onSubmit).toHaveBeenCalledWith("123456");
  },
};
