import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ProfileEmailField } from "./profile-email-field";

const meta: Meta<typeof ProfileEmailField> = {
  title: "プロフィール/ProfileEmailField",
  component: ProfileEmailField,
  parameters: { layout: "centered" },
  args: {
    currentEmail: "old@example.com",
    startChange: fn(async () => ({ ok: true }) as const),
    confirmChange: fn(async () => ({ ok: true }) as const),
  },
};

export default meta;

type Story = StoryObj<typeof ProfileEmailField>;

const openForm = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.click(
    canvas.getByRole("button", { name: "メールアドレスを変更する" }),
  );
  return canvas.findByLabelText("新しいメールアドレス");
};

const requestCode = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.type(await openForm(canvasElement), "new@example.com");
  await userEvent.click(
    canvas.getByRole("button", { name: "確認コードを送信する" }),
  );
};

const enterCode = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.type(await canvas.findByLabelText("確認コード"), "123456");
};

export const Initial: Story = {
  name: "普段は、現在のメールアドレスと変更ボタンだけを見せる",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("old@example.com")).toBeVisible();
    await expect(
      canvas.queryByLabelText("新しいメールアドレス"),
    ).not.toBeInTheDocument();
  },
};

export const OpenForm: Story = {
  name: "変更を始めると、現在のアドレスを残したまま入力欄にカーソルを置く",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const input = await openForm(canvasElement);

    await waitFor(() => expect(input).toHaveFocus());
    await waitFor(() => expect(canvas.getByText("現在")).toBeVisible());
  },
};

export const CancelEntry: Story = {
  name: "キャンセルすると、入力欄を閉じて変更ボタンに戻る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await openForm(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "キャンセル" }));

    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "メールアドレスを変更する" }),
      ).toHaveFocus(),
    );
    await waitFor(() =>
      expect(
        canvas.queryByLabelText("新しいメールアドレス"),
      ).not.toBeInTheDocument(),
    );
    await expect(args.startChange).not.toHaveBeenCalled();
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
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "メールアドレスを変更する" }),
      ).toBeVisible(),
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

    await userEvent.type(await openForm(canvasElement), "new@");
    await userEvent.click(
      canvas.getByRole("button", { name: "確認コードを送信する" }),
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

export const CodeDestination: Story = {
  name: "コード入力中は送信先のメールアドレスだけを示す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);

    await waitFor(() => expect(canvas.getByText("送信先")).toBeVisible());
    await waitFor(() =>
      expect(canvas.getByText("new@example.com")).toBeVisible(),
    );
    await waitFor(() =>
      expect(canvas.queryByText("old@example.com")).not.toBeInTheDocument(),
    );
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

export const ExpiredCode: Story = {
  name: "コードの期限が切れると、再送を促して入力を消す",
  args: { confirmChange: async () => ({ ok: false, reason: "expiredCode" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);
    await enterCode(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "確認コードの期限が切れました。確認コードを再送してください。",
    );
    await expect(canvas.getByLabelText("確認コード")).toHaveValue("");
  },
};

export const TooManyAttempts: Story = {
  name: "コードを間違えすぎると、再送を促す",
  args: {
    confirmChange: async () => ({ ok: false, reason: "tooManyAttempts" }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);
    await enterCode(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "確認コードの入力回数が上限に達しました。確認コードを再送してください。",
    );
  },
};

export const SendFailed: Story = {
  name: "コードを送れなかったときは、送れなかったと伝える",
  args: { startChange: async () => ({ ok: false, reason: "sendFailed" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "確認コードを送信できませんでした。時間をおいて再試行してください。",
    );
  },
};

export const Sending: Story = {
  name: "コードを送る間は、ボタンの中で待ちを伝える",
  args: { startChange: () => new Promise<never>(() => undefined) },
  play: async ({ canvasElement }) => {
    await requestCode(canvasElement);

    await expect(
      await within(canvasElement).findByRole("button", {
        name: "確認コードを送信しています",
      }),
    ).toBeDisabled();
  },
};

export const ReverificationCancelled: Story = {
  name: "本人確認を中断すると変更していないことを穏当に伝える",
  args: {
    startChange: async () => ({ ok: false, reason: "reverificationStopped" }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);

    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "本人確認が完了しなかったため、メールアドレスは変更されていません",
      ),
    );
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const CancelCodeEntry: Story = {
  name: "アドレスを変えるために戻ると、入力したメールアドレスが残っている",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await requestCode(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "メールアドレスを変更" }),
    );

    await expect(
      await canvas.findByLabelText("新しいメールアドレス"),
    ).toHaveValue("new@example.com");
  },
};
