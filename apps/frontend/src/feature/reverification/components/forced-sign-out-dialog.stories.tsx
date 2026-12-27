import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import {
  type ForcedSignOutStatus,
  ログアウトの途中の印,
  ログアウトの途中の印のキー,
  本人と確認できない人のログアウト,
} from "../forced-sign-out";
import { ForcedSignOutDialog } from "./forced-sign-out-dialog";
import { ForcedSignOutGate } from "./forced-sign-out-gate";

const meta: Meta<typeof ForcedSignOutDialog> = {
  title: "本人確認/ForcedSignOutDialog",
  component: ForcedSignOutDialog,
  args: { onReload: fn(), onRetry: fn(), status: "failed" },
};

export default meta;

type Story = StoryObj<typeof ForcedSignOutDialog>;

export const Failed: Story = {
  name: "ログアウトに失敗すると、もう一度ログアウトするしか選べない",
  play: async ({ args }) => {
    const dialog = await screen.findByRole("dialog", { name: "ログアウト" });
    await expect(screen.getByRole("alert")).toHaveTextContent(
      "ログアウトできませんでした。",
    );
    await expect(screen.getAllByRole("button")).toHaveLength(1);

    await userEvent.keyboard("{Escape}");
    await expect(dialog).toBeInTheDocument();
    await expect(dialog).toHaveAttribute("data-state", "open");

    await userEvent.click(
      screen.getByRole("button", { name: "もう一度ログアウトする" }),
    );
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};

export const NeedsSignOut: Story = {
  name: "まだログアウトしていないなら、失敗とは伝えずにログアウトを求める",
  args: { status: "needsSignOut" },
  play: async ({ args }) => {
    await waitFor(() =>
      expect(
        screen.getByText("ログアウトして、もう一度ログインしてください。"),
      ).toBeVisible(),
    );
    await expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "ログアウトする" }),
    );
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};

export const Unconfirmed: Story = {
  name: "今の利用者を確認できないだけなら、再読み込みでも抜けられると伝える",
  args: { status: "unconfirmed" },
  play: async ({ args }) => {
    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "ログイン中のアカウントを確認できませんでした",
        }),
      ).toBeVisible(),
    );
    await expect(
      screen.getByText(/インターネットの接続を確認して、ページを再読み込み/),
    ).toBeVisible();
    await expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "ページを再読み込みする" }),
    );
    await expect(args.onReload).toHaveBeenCalledOnce();

    await userEvent.click(
      screen.getByRole("button", { name: "ログアウトする" }),
    );
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};

export const Checking: Story = {
  name: "誰がログインしているかを確認する間は、ログアウトしているとは伝えない",
  args: { status: "checking" },
  play: async () => {
    await expect(
      await screen.findByRole("button", { name: "確認しています" }),
    ).toBeDisabled();
    await expect(
      screen.queryByText("安全のため、ログアウトしています。"),
    ).not.toBeInTheDocument();
  },
};

export const SigningOut: Story = {
  name: "ログアウトの間は、待ちを伝えて重ねて押せなくする",
  args: { status: "signingOut" },
  play: async () => {
    await expect(
      await screen.findByRole("button", { name: "ログアウトしています" }),
    ).toBeDisabled();
  },
};

export const RetrySucceeds: Story = {
  name: "ログアウトに失敗した後、やり直して成功すると閉じる",
  beforeEach: () => () => 本人と確認できない人のログアウト.reset(),
  render: () => <ForcedSignOutGate />,
  play: async () => {
    await 本人と確認できない人のログアウト.start({
      userId: "user_b",
      signOut: () => Promise.reject(new Error("offline")),
    });

    await userEvent.click(
      await screen.findByRole("button", { name: "もう一度ログアウトする" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(本人と確認できない人のログアウト.read()).toBe("none");
  },
};

export const ResumesAfterReload: Story = {
  name: "ログアウトできないまま画面を読み込み直すと、ログアウトを再開する",
  beforeEach: () => {
    ログアウトの途中の印.write("user_b");
    return () => 本人と確認できない人のログアウト.reset();
  },
  render: () => (
    <ForcedSignOutGate fetchSignedInUserId={async () => "user_b"} />
  ),
  play: async () => {
    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith("/signin"),
    );
    await waitFor(() =>
      expect(本人と確認できない人のログアウト.needsResume()).toBe(false),
    );
  },
};

const failingCheck = { reply: Promise.withResolvers<string>() };

export const FocusAfterFailedCheck: Story = {
  name: "確認に失敗したら、そのままキーで選べるよう再読み込みのボタンへ移る",
  beforeEach: () => {
    failingCheck.reply = Promise.withResolvers<string>();
    ログアウトの途中の印.write("user_b");
    return () => 本人と確認できない人のログアウト.reset();
  },
  render: () => (
    <>
      <input aria-label="本文" />
      <ForcedSignOutGate
        fetchSignedInUserId={() => failingCheck.reply.promise}
        reloadPage={reloadPage}
      />
    </>
  ),
  play: async () => {
    await screen.findByRole("dialog", {
      name: "ログイン中のアカウントを確認しています",
    });

    failingCheck.reply.reject(new Error("offline"));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "ページを再読み込みする" }),
      ).toHaveFocus(),
    );
  },
};

export const DifferentPersonAfterReload: Story = {
  name: "読み込み直したときに違う人がログインしていれば、ログアウトさせずに使える",
  beforeEach: () => {
    ログアウトの途中の印.write("user_b");
    return () => 本人と確認できない人のログアウト.reset();
  },
  render: () => (
    <ForcedSignOutGate fetchSignedInUserId={async () => "user_a"} />
  ),
  play: async () => {
    await waitFor(() => expect(ログアウトの途中の印.read()).toBeNull());
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(getRouter().push).not.toHaveBeenCalled();
  },
};

const ほかのタブで印が変わる = (value: string | null) => {
  if (value === null) {
    ログアウトの途中の印.remove();
  } else {
    ログアウトの途中の印.write(value);
  }
  window.dispatchEvent(
    new StorageEvent("storage", { key: ログアウトの途中の印のキー }),
  );
};

const reloadPage = fn();

export const FollowsOtherTabs: Story = {
  name: "ほかのタブに合わせて操作を止め、ログインし直されたら画面を読み込み直す",
  beforeEach: () => {
    reloadPage.mockClear();
    return () => 本人と確認できない人のログアウト.reset();
  },
  render: () => <ForcedSignOutGate reloadPage={reloadPage} />,
  play: async () => {
    ほかのタブで印が変わる("user_b");
    await expect(
      await screen.findByRole("button", { name: "ログアウトする" }),
    ).toBeEnabled();
    await expect(reloadPage).not.toHaveBeenCalled();

    ほかのタブで印が変わる(null);
    await waitFor(() => expect(reloadPage).toHaveBeenCalledOnce());
  },
};

export const ReleasedWhileAway: Story = {
  name: "ログイン画面にいる間に別のタブでログインし直されたら、アプリに戻ったときに解除する",
  beforeEach: async () => {
    reloadPage.mockClear();
    await 本人と確認できない人のログアウト.start({
      userId: "user_b",
      signOut: () => Promise.reject(new Error("offline")),
    });
    ログアウトの途中の印.remove();
    return () => 本人と確認できない人のログアウト.reset();
  },
  render: () => <ForcedSignOutGate reloadPage={reloadPage} />,
  play: async () => {
    await waitFor(() => expect(reloadPage).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  },
};

function FailsAgain() {
  const [status, setStatus] = useState<ForcedSignOutStatus>("failed");
  const retry = () => {
    setStatus("signingOut");
    setTimeout(() => setStatus("failed"), 50);
  };
  return (
    <ForcedSignOutDialog onReload={fn()} onRetry={retry} status={status} />
  );
}

export const FailsAgainKeepsFocus: Story = {
  name: "やり直しても失敗したときは、続けて押せるようボタンへ戻る",
  render: () => <FailsAgain />,
  play: async () => {
    await userEvent.click(
      await screen.findByRole("button", { name: "もう一度ログアウトする" }),
    );
    await screen.findByRole("button", { name: "ログアウトしています" });

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "もう一度ログアウトする" }),
      ).toHaveFocus(),
    );
  },
};
