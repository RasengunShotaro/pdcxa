import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { GlassSheet } from "./glass-sheet";

const onContinue = fn();

const meta: Meta<typeof GlassSheet> = {
  title: "共通/GlassSheet",
  component: GlassSheet,
  args: {
    open: true,
    onOpenChange: fn(),
    title: "プロフィール設定",
    description: "プロフィールを変える",
    children: <p className="rounded-2xl bg-sheet-group p-5">設定の中身</p>,
  },
};

export default meta;

type Story = StoryObj<typeof GlassSheet>;

const onCloseUpper = fn();

const withUpperSheet: Story["render"] = (args) => (
  <>
    <GlassSheet {...args} />
    <GlassSheet
      description="本人か確かめる"
      onOpenChange={onCloseUpper}
      open
      title="本人確認"
    >
      <button className="bg-card p-4" onClick={onContinue} type="button">
        本人確認を続ける
      </button>
    </GlassSheet>
  </>
);

export const ClickUpperSheet: Story = {
  name: "上に重なったシートを操作しても、下のシートは開いたまま",
  render: withUpperSheet,
  play: async ({ args }) => {
    onContinue.mockClear();

    await userEvent.click(await screen.findByText("本人確認を続ける"));

    await expect(onContinue).toHaveBeenCalledOnce();
    await expect(args.onOpenChange).not.toHaveBeenCalled();
  },
};

export const EscapeUpperSheet: Story = {
  name: "Escapeでは、上に重なったシートだけを閉じる",
  render: withUpperSheet,
  play: async ({ args }) => {
    onCloseUpper.mockClear();
    await screen.findByText("本人確認を続ける");

    await userEvent.keyboard("{Escape}");

    await expect(onCloseUpper).toHaveBeenCalledWith(false);
    await expect(args.onOpenChange).not.toHaveBeenCalled();
  },
};

export const EscapeCloses: Story = {
  name: "Escapeで閉じる",
  play: async ({ args }) => {
    await screen.findByText("設定の中身");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(args.onOpenChange).toHaveBeenCalledWith(false));
  },
};

export const FocusKeepsFrame: Story = {
  name: "長い中身の下にある入力欄へ移っても、シートの枠はずれない",
  args: {
    children: (
      <div>
        <div className="h-[2000px]" />
        <label className="sr-only" htmlFor="last-sheet-field">
          最後の入力欄
        </label>
        <input id="last-sheet-field" />
      </div>
    ),
  },
  play: async () => {
    const input = await screen.findByLabelText("最後の入力欄");
    const sheet = screen.getByRole("dialog");

    input.focus();

    await expect(input).toHaveFocus();
    await expect(sheet.scrollHeight).toBe(sheet.clientHeight);
    await expect(sheet.scrollTop).toBe(0);
  },
};
