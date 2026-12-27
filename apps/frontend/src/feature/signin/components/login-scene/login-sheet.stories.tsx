import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { LoginSheet } from "./login-sheet";

const meta: Meta<typeof LoginSheet> = {
  title: "サインイン/LoginSheet",
  component: LoginSheet,
  parameters: { layout: "centered" },
  args: {
    title: "ログイン",
    description: "メールに届く確認コードでログインできます",
    children: <p className="px-1 text-sm">フォームがここに入る</p>,
  },
};

export default meta;

type Story = StoryObj<typeof LoginSheet>;

export const Default: Story = {
  name: "見出しと説明を出し、見出しでシートに名前を付ける",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const sheet = canvas.getByRole("region", { name: "ログイン" });

    expect(sheet).toHaveTextContent("メールに届く確認コードでログインできます");
  },
};

export const WithFooter: Story = {
  name: "フッターを渡すとフォームの下に出す",
  args: {
    footer: <a href="/signin">ログインに戻る</a>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const link = canvas.getByRole("link", { name: "ログインに戻る" });

    expect(link).toBeVisible();
  },
};
