import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ProfileEmailField } from "./profile-email-field";

const meta: Meta<typeof ProfileEmailField> = {
  title: "プロフィール/ProfileEmailField",
  component: ProfileEmailField,
  parameters: { layout: "centered" },
  args: {
    currentEmail: "old@example.com",
    startChange: fn(async () => ({ ok: true, step: "codeSent" }) as const),
    confirmChange: fn(
      async () =>
        ({ ok: true, step: "changed", previousEmail: "removed" }) as const,
    ),
  },
};

export default meta;

type Story = StoryObj<typeof ProfileEmailField>;

const requestCode = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.type(
    canvas.getByLabelText("新しいメールアドレス"),
    "new@example.com",
  );
  await userEvent.click(
    canvas.getByRole("button", { name: "確認コードを送る" }),
  );
};

const enterCode = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.type(await canvas.findByLabelText("確認コード"), "123456");
  await userEvent.click(canvas.getByRole("button", { name: "変更する" }));
};

export const Initial: Story = {
  name: "現在のメールアドレスを表示する",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("old@example.com")).toBeVisible();
  },
};

export const ChangeSuccess: Story = {
  name: "届いたコードを入力すると変更の完了を伝える",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);
    await enterCode(canvasElement);

    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "メールアドレスを変更しました",
      ),
    );
    await expect(args.confirmChange).toHaveBeenCalledWith({
      email: "new@example.com",
      code: "123456",
    });
  },
};

export const InvalidEmail: Story = {
  name: "形式が正しくないメールアドレスは送る前に断る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("新しいメールアドレス"), "new@");
    await userEvent.click(
      canvas.getByRole("button", { name: "確認コードを送る" }),
    );

    await expect(
      await canvas.findByText("メールアドレスの形式が正しくありません"),
    ).toBeVisible();
    await expect(args.startChange).not.toHaveBeenCalled();
  },
};

export const EmailTaken: Story = {
  name: "既に使われているメールアドレスだと別のものを求める",
  args: { startChange: async () => ({ ok: false, reason: "taken" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "このメールアドレスは既に使われています",
    );
  },
};

export const Offline: Story = {
  name: "通信できないときは接続の確認を促し、入力を残す",
  args: { startChange: async () => ({ ok: false, reason: "offline" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
    );
    await expect(canvas.getByLabelText("新しいメールアドレス")).toHaveValue(
      "new@example.com",
    );
  },
};

export const TooManyUnverified: Story = {
  name: "確認が終わっていないアドレスが上限に達していると管理者への連絡を促す",
  args: {
    startChange: async () => ({ ok: false, reason: "tooManyUnverified" }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "確認が終わっていないメールアドレスが上限に達しています。管理者に連絡してください。",
    );
  },
};

export const CodeDestination: Story = {
  name: "コード入力中は送信先のメールアドレスだけを示す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);

    await expect(await canvas.findByText("送信先")).toBeVisible();
    await expect(canvas.getByText("new@example.com")).toBeVisible();
    await expect(canvas.queryByText("old@example.com")).not.toBeInTheDocument();
  },
};

export const IncorrectCode: Story = {
  name: "コードが違うときは入力画面に留まり再入力を促す",
  args: { confirmChange: async () => ({ ok: false, reason: "incorrectCode" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);
    await enterCode(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "確認コードが正しくありません",
    );
    await expect(canvas.getByLabelText("確認コード")).toBeInTheDocument();
  },
};

export const ReverificationCancelled: Story = {
  name: "本人確認を中断すると変更していないことを穏当に伝える",
  args: { startChange: async () => ({ ok: false, reason: "cancelled" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);

    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "本人確認が完了しなかったため、メールアドレスは変更していません",
      ),
    );
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const PreviousEmailRemains: Story = {
  name: "以前のメールアドレスを消せなかったときは変更済みだが残っていると伝える",
  args: {
    confirmChange: async () => ({
      ok: true,
      step: "changed",
      previousEmail: "remains",
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);
    await enterCode(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "変更しましたが、以前のメールアドレスを削除できませんでした",
    );
  },
};

export const ResendCode: Story = {
  name: "コードを再送すると同じメールアドレスへもう一度送る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "再送する" }),
    );

    await waitFor(() => expect(args.startChange).toHaveBeenCalledTimes(2));
    await expect(args.startChange).toHaveBeenLastCalledWith("new@example.com");
  },
};

export const CancelCodeEntry: Story = {
  name: "コード入力をやめると入力したメールアドレスを残して戻る",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "やめる" }),
    );

    await expect(
      await canvas.findByLabelText("新しいメールアドレス"),
    ).toHaveValue("new@example.com");
  },
};
