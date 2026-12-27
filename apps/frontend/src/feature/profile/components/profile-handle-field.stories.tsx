import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ProfileHandleField } from "./profile-handle-field";

const meta: Meta<typeof ProfileHandleField> = {
  title: "プロフィール/ProfileHandleField",
  component: ProfileHandleField,
  parameters: { layout: "centered" },
  args: {
    defaultValues: { handle: "pdcxa" },
    onSubmit: () => Promise.resolve({ ok: true }),
  },
};

export default meta;

type Story = StoryObj<typeof ProfileHandleField>;

const inlineStatusText = (canvasElement: HTMLElement): string | undefined =>
  canvasElement.querySelector('p[role="status"]')?.textContent ?? undefined;

export const SubmitSuccess: Story = {
  name: "保存に成功すると完了メッセージを画面内に表示する",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("ID"), "2");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));

    await waitFor(() =>
      expect(inlineStatusText(canvasElement)).toBe("IDを変更しました"),
    );
  },
};

export const SaveDisabledUntilChanged: Story = {
  name: "IDを変更するまで保存ボタンを押せない",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("button", { name: "保存する" }),
    ).toBeDisabled();
  },
};

export const WhitespaceShowsFieldError: Story = {
  name: "空白を含む入力は送信前に入力欄の直下で弾く",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("ID");

    await userEvent.clear(input);
    await userEvent.type(input, "pd cxa");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));

    await waitFor(() =>
      expect(
        canvas.getByText(
          "IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください",
        ),
      ).toBeInTheDocument(),
    );
  },
};

export const HandleTakenShowsAlert: Story = {
  name: "既に使われているIDだと専用の案内を画面内 Alert に出す",
  args: {
    onSubmit: () => Promise.resolve({ ok: false, reason: "taken" }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("ID"), "2");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));

    await waitFor(() =>
      expect(
        canvas.getByText(
          "このIDは既に使われています。別のIDを入力してください。",
        ),
      ).toBeInTheDocument(),
    );
  },
};

export const InvalidCharacterShowsFieldError: Story = {
  name: "使えない文字を含むと、送る前に使える文字を伝える",
  args: { onSubmit: fn(async () => ({ ok: true }) as const) },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("ID"), ".jp");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));

    await expect(
      await canvas.findByText(
        "IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください",
      ),
    ).toBeVisible();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const RestoredHandleClearsError: Story = {
  name: "規則に合わない今のIDへ戻すと、エラーが消える",
  args: { defaultValues: { handle: "a.b" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const message =
      "IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください";

    await userEvent.type(canvas.getByLabelText("ID"), "!");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));
    await expect(await canvas.findByText(message)).toBeInTheDocument();
    await userEvent.type(canvas.getByLabelText("ID"), "{Backspace}");

    await waitFor(() =>
      expect(canvas.queryByText(message)).not.toBeInTheDocument(),
    );
  },
};

export const UpdateFailureShowsAlert: Story = {
  name: "保存に失敗すると再試行を促す Alert を出す",
  args: {
    onSubmit: () => Promise.resolve({ ok: false, reason: "unknown" }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("ID"), "2");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));

    await waitFor(() =>
      expect(
        canvas.getByText(
          "IDの変更に失敗しました。時間をおいて再試行してください。",
        ),
      ).toBeInTheDocument(),
    );
  },
};
