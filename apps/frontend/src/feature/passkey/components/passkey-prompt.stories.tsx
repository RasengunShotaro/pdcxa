import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { AddPasskeyResult } from "../add-passkey";
import { PasskeyPrompt } from "./passkey-prompt";

const meta: Meta<typeof PasskeyPrompt> = {
  title: "パスキー/PasskeyPrompt",
  component: PasskeyPrompt,
  args: {
    open: true,
    onAdd: fn(async (): Promise<AddPasskeyResult> => ({ ok: true })),
    onClose: fn(),
    onPostpone: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof PasskeyPrompt>;

const screen = () => within(document.body);

const add = async () => {
  await userEvent.click(
    await screen().findByRole("button", { name: "パスキーを追加" }),
  );
};

export const Ask: Story = {
  name: "この端末にパスキーを追加するよう勧める",
  play: async () => {
    const dialog = await screen().findByRole("dialog", { name: "パスキー" });

    await waitFor(() =>
      expect(
        within(dialog).getByRole("heading", {
          name: "この端末にパスキーを追加",
        }),
      ).toBeVisible(),
    );
  },
};

export const Postpone: Story = {
  name: "「あとで」を選ぶと、追加せずに後回しにする",
  play: async ({ args }) => {
    await userEvent.click(
      await screen().findByRole("button", { name: "あとで" }),
    );

    await expect(args.onPostpone).toHaveBeenCalledTimes(1);
    await expect(args.onAdd).not.toHaveBeenCalled();
  },
};

export const Dismiss: Story = {
  name: "選ばずに閉じたときは「あとで」と同じに扱う",
  play: async ({ args }) => {
    await screen().findByRole("dialog");

    await userEvent.keyboard("{Escape}");

    await expect(args.onPostpone).toHaveBeenCalledTimes(1);
  },
};

export const Adding: Story = {
  name: "追加しているあいだも「あとで」を選べる",
  args: { onAdd: fn(() => new Promise<AddPasskeyResult>(() => {})) },
  play: async () => {
    await add();

    await expect(
      await screen().findByRole("button", { name: "追加しています" }),
    ).toBeDisabled();
    await expect(
      screen().getByRole("button", { name: "あとで" }),
    ).toBeEnabled();
  },
};

export const Added: Story = {
  name: "追加できたら完了を伝え、閉じても後回しにはしない",
  play: async ({ args }) => {
    await add();

    await expect(
      await screen().findByRole("heading", { name: "パスキーを追加しました" }),
    ).toHaveFocus();
    await userEvent.click(screen().getByRole("button", { name: "閉じる" }));
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await expect(args.onPostpone).not.toHaveBeenCalled();
  },
};

export const Cancelled: Story = {
  name: "本人が取り消したときは、失敗とせずもう一度選べる",
  args: { onAdd: async () => ({ ok: false, reason: "cancelled" }) },
  play: async () => {
    await add();

    await waitFor(() =>
      expect(screen().getByRole("status")).toHaveTextContent(
        "パスキーの追加がキャンセルされました。もう一度お試しいただくか、「あとで」を選んでください。",
      ),
    );
    await expect(screen().queryByRole("alert")).not.toBeInTheDocument();
    await expect(
      screen().getByRole("button", { name: "パスキーを追加" }),
    ).toBeEnabled();
  },
};

export const AlreadyRegistered: Story = {
  name: "既にパスキーがある端末では、追加が要らないと伝える",
  args: { onAdd: async () => ({ ok: false, reason: "alreadyRegistered" }) },
  play: async () => {
    await add();

    await expect(await screen().findByRole("alert")).toHaveTextContent(
      "この端末には、既にパスキーがあります。追加しなくても、パスキーでログインできます。",
    );
  },
};

export const NotFresh: Story = {
  name: "ログインから時間がたっていたら、プロフィールからの追加を案内する",
  args: { onAdd: async () => ({ ok: false, reason: "notFresh" }) },
  play: async () => {
    await add();

    await expect(await screen().findByRole("alert")).toHaveTextContent(
      "ログインから時間がたったため、追加できませんでした。プロフィール画面から追加してください。",
    );
  },
};

export const Offline: Story = {
  name: "通信できないときは、接続の確認を促し、もう一度追加できる",
  args: { onAdd: async () => ({ ok: false, reason: "offline" }) },
  play: async () => {
    await add();

    await expect(await screen().findByRole("alert")).toHaveTextContent(
      "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
    );
    await expect(
      screen().getByRole("button", { name: "パスキーを追加" }),
    ).toBeEnabled();
  },
};

export const UnknownFailure: Story = {
  name: "原因が分からない失敗は、時間をおいた再試行を促す",
  args: { onAdd: async () => ({ ok: false, reason: "unknown" }) },
  play: async () => {
    await add();

    await expect(await screen().findByRole("alert")).toHaveTextContent(
      "パスキーを追加できませんでした。時間をおいて再試行してください。",
    );
  },
};
