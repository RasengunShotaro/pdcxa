import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import type { SignInFlow } from "@/lib/auth/sign-in-flow";
import { ReverificationDialog } from "./reverification-dialog";

const okFlow: SignInFlow = {
  signInWithPasskey: async () => ({ ok: true }),
  sendCode: async () => ({ ok: true }),
  signInWithCode: async () => ({ ok: true }),
};

const meta: Meta<typeof ReverificationDialog> = {
  title: "本人確認/ReverificationDialog",
  component: ReverificationDialog,
  args: {
    email: "taro@example.com",
    flow: okFlow,
    isOpen: true,
    isPasskeyAvailable: true,
    onCancel: fn(),
    onSignedIn: fn(async () => "same" as const),
  },
};

export default meta;

type Story = StoryObj<typeof ReverificationDialog>;

const clickButton = async (name: string) =>
  userEvent.click(await screen.findByRole("button", { name }));

export const ChooseMethod: Story = {
  name: "理由を伝え、パスキーかメールのコードを選べる",
  play: async () => {
    await expect(
      await screen.findByRole("heading", {
        name: "変更を続けるには、本人確認が必要です",
      }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("button", { name: "パスキーで確認する" }),
    ).toBeEnabled();
    await expect(
      screen.getByRole("button", { name: "メールの確認コードで確認する" }),
    ).toBeEnabled();
  },
};

export const PasskeySuccess: Story = {
  name: "パスキーで確かめると、誰が確かめたかの照合に進む",
  play: async ({ args }) => {
    await clickButton("パスキーで確認する");

    await waitFor(() =>
      expect(args.onSignedIn).toHaveBeenCalledWith("passkey"),
    );
  },
};

export const PasskeyFailed: Story = {
  name: "パスキーで確かめられないと、もう一度かメールのコードを案内する",
  args: { flow: { ...okFlow, signInWithPasskey: async () => ({ ok: false }) } },
  play: async ({ args }) => {
    await clickButton("パスキーで確認する");

    await expect(await screen.findByRole("alert")).toHaveTextContent(
      "パスキーで確認できませんでした。もう一度試すか、メールの確認コードで本人確認をしてください。",
    );
    await expect(args.onSignedIn).not.toHaveBeenCalled();
  },
};

export const Waiting: Story = {
  name: "確かめている間は、画面を閉じられない",
  args: {
    flow: {
      ...okFlow,
      signInWithPasskey: () => new Promise<never>(() => undefined),
    },
  },
  play: async ({ args }) => {
    await clickButton("パスキーで確認する");
    await expect(
      await screen.findByRole("button", { name: "確認しています" }),
    ).toBeDisabled();

    await userEvent.keyboard("{Escape}");

    await expect(args.onCancel).not.toHaveBeenCalled();
  },
};

export const CodeSuccess: Story = {
  name: "今のメールアドレスに届いたコードで確かめられる",
  args: {
    flow: {
      ...okFlow,
      sendCode: fn(okFlow.sendCode),
      signInWithCode: fn(okFlow.signInWithCode),
    },
  },
  play: async ({ args }) => {
    await clickButton("メールの確認コードで確認する");
    await userEvent.type(await screen.findByLabelText("確認コード"), "123456");

    await waitFor(() => expect(args.onSignedIn).toHaveBeenCalledWith("code"));
    await expect(args.flow.sendCode).toHaveBeenCalledWith("taro@example.com");
    await expect(args.flow.signInWithCode).toHaveBeenCalledWith({
      email: "taro@example.com",
      code: "123456",
    });
  },
};

export const SendCodeTooMany: Story = {
  name: "コードを送りすぎると、時間をおくよう伝えて選択に留まる",
  args: {
    flow: {
      ...okFlow,
      sendCode: async () => ({ ok: false, reason: "tooMany" }),
    },
  },
  play: async () => {
    await clickButton("メールの確認コードで確認する");

    await expect(await screen.findByRole("alert")).toHaveTextContent(
      "操作の回数が多すぎます。時間をおいて再試行してください。",
    );
    await expect(screen.queryByLabelText("確認コード")).not.toBeInTheDocument();
  },
};

export const IncorrectCode: Story = {
  name: "コードが違うと、確かめたことにせず再入力を促す",
  args: {
    flow: {
      ...okFlow,
      signInWithCode: async () => ({ ok: false, reason: "incorrectCode" }),
    },
  },
  play: async ({ args }) => {
    await clickButton("メールの確認コードで確認する");
    await userEvent.type(await screen.findByLabelText("確認コード"), "000000");

    await expect(await screen.findByRole("alert")).toHaveTextContent(
      "確認コードが正しくありません",
    );
    await expect(args.onSignedIn).not.toHaveBeenCalled();
  },
};

export const UnknownPerson: Story = {
  name: "誰が確かめたか分からないと、先へ進めずやり直しを促す",
  args: { onSignedIn: async () => "unknown" },
  play: async () => {
    await clickButton("パスキーで確認する");

    await expect(await screen.findByRole("alert")).toHaveTextContent(
      "本人確認ができませんでした。もう一度お試しください。",
    );
  },
};

export const BackToMethods: Story = {
  name: "コードの入力から、確かめる方法の選択に戻れる",
  play: async () => {
    await clickButton("メールの確認コードで確認する");
    await clickButton("ほかの方法で確認する");

    await expect(
      await screen.findByRole("button", { name: "パスキーで確認する" }),
    ).toBeEnabled();
  },
};

export const WithoutPasskey: Story = {
  name: "パスキーを使えないときは、メールのコードだけを出す",
  args: { isPasskeyAvailable: false },
  play: async () => {
    await expect(
      await screen.findByRole("button", {
        name: "メールの確認コードで確認する",
      }),
    ).toBeEnabled();
    await expect(
      screen.queryByRole("button", { name: "パスキーで確認する" }),
    ).not.toBeInTheDocument();
  },
};

export const Cancel: Story = {
  name: "確かめずに閉じられる",
  play: async ({ args }) => {
    await screen.findByRole("button", { name: "パスキーで確認する" });

    await userEvent.keyboard("{Escape}");

    await expect(args.onCancel).toHaveBeenCalledOnce();
  },
};
