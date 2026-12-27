import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { SupportRequestForm } from "./support-request-form";

const meta: Meta<typeof SupportRequestForm> = {
  title: "サインイン/SupportRequestForm",
  component: SupportRequestForm,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-71">
        <Story />
      </div>
    ),
  ],
  args: {
    defaultEmail: "user@example.com",
    onBack: fn(),
    onSubmit: fn(async () => ({ ok: true }) as const),
  },
};

export default meta;

type Story = StoryObj<typeof SupportRequestForm>;

const お問い合わせ内容を送る = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.type(
    canvas.getByLabelText("お問い合わせ内容"),
    "機種変更をしました",
  );
  await userEvent.click(
    canvas.getByRole("button", { name: "問い合わせを送信する" }),
  );
};

export const EmailKnown: Story = {
  name: "アドレスが入っていれば、ひとことから書き始められる",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByLabelText("お問い合わせ内容")).toHaveFocus();
  },
};

export const EmailUnknown: Story = {
  name: "アドレスが空なら、アドレスから書き始められる",
  args: { defaultEmail: "" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByLabelText("登録済みのメールアドレス"),
    ).toHaveFocus();
  },
};

export const EmptyMessage: Story = {
  name: "ひとことが空なら、送らずに断る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole("button", { name: "問い合わせを送信する" }),
    );

    await expect(
      await canvas.findByText("お問い合わせ内容を入力してください"),
    ).toBeVisible();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const Pending: Story = {
  name: "送っている間は、ボタンの中で待ちを伝える",
  args: { onSubmit: () => new Promise(() => {}) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await お問い合わせ内容を送る(canvasElement);

    await expect(
      await canvas.findByRole("button", { name: "送信しています" }),
    ).toBeDisabled();
  },
};

export const TooMany: Story = {
  name: "送る回数が上限を超えると、時間をおくよう伝える",
  args: { onSubmit: async () => ({ ok: false, reason: "tooMany" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await お問い合わせ内容を送る(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "操作の回数が多すぎます。時間をおいて再試行してください。",
    );
  },
};

export const Failed: Story = {
  name: "送れなかったときは、書いた内容を残して再試行を促す",
  args: { onSubmit: async () => ({ ok: false, reason: "unknown" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await お問い合わせ内容を送る(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "通信に失敗しました。時間をおいて再試行してください。",
    );
    await expect(canvas.getByLabelText("お問い合わせ内容")).toHaveValue(
      "機種変更をしました",
    );
  },
};
