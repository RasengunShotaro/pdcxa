import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import { メールでログインした直後の印 } from "../just-signed-in";
import { 案内を後にした日時 } from "../prompt-postponed";
import { PasskeyPromptGate } from "./passkey-prompt-gate";

const clearMarks = () => {
  window.localStorage.clear();
  window.sessionStorage.clear();
};

const meta: Meta<typeof PasskeyPromptGate> = {
  title: "パスキー/PasskeyPromptGate",
  component: PasskeyPromptGate,
  render: () => (
    <>
      <p>アプリの画面</p>
      <PasskeyPromptGate />
    </>
  ),
  beforeEach: () => {
    clearMarks();
    return clearMarks;
  },
};

export default meta;

type Story = StoryObj<typeof PasskeyPromptGate>;

const screen = () => within(document.body);

export const JustSignedIn: Story = {
  name: "ログインした直後に1度だけ案内を出す",
  beforeEach: () => {
    メールでログインした直後の印.付ける();
  },
  play: async () => {
    await waitFor(() => expect(screen().getByRole("dialog")).toBeVisible());

    await expect(メールでログインした直後の印.ある()).toBe(false);
  },
};

export const NotJustSignedIn: Story = {
  name: "ログインした直後でなければ案内を出さない",
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("アプリの画面")).toBeVisible();

    await expect(screen().queryByRole("dialog")).not.toBeInTheDocument();
  },
};

export const PasskeyUsed: Story = {
  name: "この端末でパスキーを使ったことがあれば、直後でも出さない",
  beforeEach: () => {
    メールでログインした直後の印.付ける();
    パスキーの印.付ける();
  },
  play: async () => {
    await waitFor(() =>
      expect(メールでログインした直後の印.ある()).toBe(false),
    );

    await expect(screen().queryByRole("dialog")).not.toBeInTheDocument();
  },
};

export const Postponed: Story = {
  name: "「あとで」を選ぶと閉じ、選んだ日時を覚える",
  beforeEach: () => {
    メールでログインした直後の印.付ける();
  },
  play: async () => {
    await userEvent.click(
      await screen().findByRole("button", { name: "あとで" }),
    );

    await waitFor(() =>
      expect(screen().queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(案内を後にした日時.読む()).toBeInstanceOf(Date);
    await expect(パスキーの印.ある()).toBe(false);
  },
};

export const Added: Story = {
  name: "追加に成功すると、この端末でパスキーを使ったことを覚える",
  beforeEach: () => {
    メールでログインした直後の印.付ける();
  },
  play: async () => {
    await userEvent.click(
      await screen().findByRole("button", { name: "パスキーを追加" }),
    );

    await waitFor(() =>
      expect(
        screen().getByRole("heading", { name: "パスキーを追加しました" }),
      ).toBeVisible(),
    );
    await expect(パスキーの印.ある()).toBe(true);
    await expect(案内を後にした日時.読む()).toBeNull();
  },
};

const waitingOverlay = () => {
  const overlay = document.createElement("div");
  overlay.dataset.enterApp = "morph";
  document.body.appendChild(overlay);
  return overlay;
};

export const AfterEnterTransition: Story = {
  name: "アプリへ入る演出が終わるまで待ってから案内を出す",
  beforeEach: () => {
    メールでログインした直後の印.付ける();
    const overlay = waitingOverlay();
    return () => overlay.remove();
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("アプリの画面")).toBeVisible();
    await expect(screen().queryByRole("dialog")).not.toBeInTheDocument();

    document.querySelector("[data-enter-app]")?.remove();

    await waitFor(() => expect(screen().getByRole("dialog")).toBeVisible());
  },
};
