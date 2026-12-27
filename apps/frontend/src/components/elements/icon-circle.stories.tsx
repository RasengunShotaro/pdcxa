import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CircleCheck, Fingerprint, TriangleAlert } from "lucide-react";
import { expect, waitFor } from "storybook/test";
import { IconCircle } from "./icon-circle";

const meta: Meta<typeof IconCircle> = {
  title: "共通/IconCircle",
  component: IconCircle,
  parameters: { layout: "centered" },
  args: { icon: Fingerprint },
};

export default meta;

type Story = StoryObj<typeof IconCircle>;

export const Default: Story = { name: "段の内容を絵で示す" };

export const Small: Story = {
  name: "行の中では小さく示す",
  args: { size: "small" },
};

export const Problem: Story = {
  name: "進めないことを色で示す",
  args: { icon: TriangleAlert, tone: "problem" },
};

export const Pops: Story = {
  name: "済んだことを、弾んで現れる絵で示す",
  args: { icon: CircleCheck, pops: true },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector("svg")?.parentElement).toHaveStyle({
        opacity: "1",
      }),
    );
  },
};
