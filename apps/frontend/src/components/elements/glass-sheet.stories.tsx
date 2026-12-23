import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { createPortal } from "react-dom";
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

const withIdentityCheck: Story["render"] = (args) => (
  <>
    <GlassSheet {...args} />
    {createPortal(
      <div className="cl-modalBackdrop fixed inset-0 z-100 grid place-items-center">
        <button className="bg-card p-4" onClick={onContinue} type="button">
          本人確認を続ける
        </button>
      </div>,
      document.body,
    )}
  </>
);

export const ClickIdentityCheck: Story = {
  name: "上に出た本人確認画面をマウスで操作でき、シートは開いたまま",
  render: withIdentityCheck,
  play: async ({ args }) => {
    onContinue.mockClear();

    await userEvent.click(await screen.findByText("本人確認を続ける"));

    await expect(onContinue).toHaveBeenCalledOnce();
    await expect(args.onOpenChange).not.toHaveBeenCalled();
  },
};

export const EscapeIdentityCheck: Story = {
  name: "本人確認画面が出ている間のEscapeではシートを閉じない",
  render: withIdentityCheck,
  play: async ({ args }) => {
    await screen.findByText("本人確認を続ける");

    await userEvent.keyboard("{Escape}");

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
