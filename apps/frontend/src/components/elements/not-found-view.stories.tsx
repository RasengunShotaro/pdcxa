import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { NotFoundView } from "./not-found-view";

const meta: Meta<typeof NotFoundView> = {
  title: "共通/NotFoundView",
  component: NotFoundView,
  parameters: { layout: "fullscreen" },
};

export default meta;

type Story = StoryObj<typeof NotFoundView>;

export const Default: Story = {
  name: "ページが無いことを伝え、ボタン全体がホームへのリンクになる",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "ページが見つかりません" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("link", { name: "ホームに戻る" }),
    ).toHaveAttribute("href", "/");
    await expect(canvas.queryByRole("button")).not.toBeInTheDocument();
  },
};
