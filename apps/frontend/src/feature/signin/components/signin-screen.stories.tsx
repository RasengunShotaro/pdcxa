import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import { LoginScene } from "./login-scene/login-scene";
import { SignInForm } from "./signin-form";

const 入場の演出 = () => document.querySelector("[data-enter-app]");

const meta: Meta<typeof SignInForm> = {
  title: "サインイン/ログイン画面",
  component: SignInForm,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <LoginScene>
        <Story />
      </LoginScene>
    ),
  ],
  beforeEach: async () => {
    パスキーの印.消す();
    await waitFor(() => expect(入場の演出()).not.toBeInTheDocument(), {
      timeout: 5000,
    });
  },
  args: {
    flow: {
      signInWithPasskey: async () => ({ ok: false }),
      sendCode: async () => ({ ok: true }),
      signInWithCode: async () => ({ ok: false, reason: "incorrectCode" }),
    },
    sendSupportRequest: async () => ({ ok: true }),
    loadPage: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof SignInForm>;

export const Default: Story = {
  name: "水滴の背景の上に、ログインのシートを出す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole("region", { name: "ログイン" }),
    ).toBeVisible();
  },
};

export const EnterAppByPasskey: Story = {
  name: "パスキーでログインすると、アプリへ入る演出を始める",
  args: {
    flow: {
      signInWithPasskey: async () => ({ ok: true }),
      sendCode: async () => ({ ok: true }),
      signInWithCode: async () => ({ ok: true }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    );

    await waitFor(() => expect(入場の演出()).toBeInTheDocument());
  },
};

export const EnterAppByCode: Story = {
  name: "メールのコードでログインすると、アプリへ入る演出を始める",
  args: EnterAppByPasskey.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      await canvas.findByLabelText("メールアドレス"),
      "user@example.com",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "確認コードを受け取る" }),
    );

    await userEvent.type(await canvas.findByLabelText("確認コード"), "123456");

    await waitFor(() => expect(入場の演出()).toBeInTheDocument());
  },
};
