import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Hand } from "lucide-react";
import { MotionConfig } from "motion/react";
import { expect } from "storybook/test";
import { WelcomeMark } from "./welcome-mark";

const meta: Meta<typeof WelcomeMark> = {
  title: "サインイン/WelcomeMark",
  component: WelcomeMark,
  parameters: { layout: "centered" },
  args: { icon: Hand },
};

export default meta;

type Story = StoryObj<typeof WelcomeMark>;

const rippleIn = (canvasElement: HTMLElement) =>
  canvasElement.querySelector(".border-primary-300");

export const Ripples: Story = {
  name: "ふだんは波紋を見せる",
  play: async ({ canvasElement }) => {
    await expect(rippleIn(canvasElement)).toHaveStyle({ display: "block" });
  },
};

export const SameContentWhenMotionIsReduced: Story = {
  name: "設定を知らないサーバーと同じ内容になるよう、動きを減らす端末でも中身を変えない",
  decorators: [
    (Story) => (
      <MotionConfig reducedMotion="always">
        <Story />
      </MotionConfig>
    ),
  ],
  play: async ({ canvasElement }) => {
    await expect(rippleIn(canvasElement)).toBeInTheDocument();
  },
};

export const HiddenByAppSetting: Story = {
  name: "アプリの設定で動きを減らすと、波紋を見せない",
  beforeEach: () => () =>
    document.documentElement.classList.remove("reduce-motion"),
  play: async ({ canvasElement }) => {
    document.documentElement.classList.add("reduce-motion");

    await expect(rippleIn(canvasElement)).toHaveStyle({ display: "none" });
  },
};
