import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MotionConfig } from "motion/react";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Button } from "@/components/ui/button";
import { StepTransition } from "./step-transition";

function TwoSteps() {
  const [step, setStep] = useState<"first" | "second">("first");
  return (
    <div className="w-80">
      <StepTransition
        direction={step === "first" ? "back" : "forward"}
        step={step}
      >
        {step === "first" ? (
          <div className="grid h-40 content-center gap-3">
            <p>最初の段</p>
            <Button onClick={() => setStep("second")} type="button">
              進む
            </Button>
          </div>
        ) : (
          <div className="grid gap-3">
            <p>次の段</p>
            <Button onClick={() => setStep("first")} type="button">
              戻る
            </Button>
          </div>
        )}
      </StepTransition>
    </div>
  );
}

const meta: Meta<typeof TwoSteps> = {
  title: "共通/StepTransition",
  component: TwoSteps,
  parameters: { layout: "centered" },
};

export default meta;

type Story = StoryObj<typeof TwoSteps>;

export const Forward: Story = {
  name: "段が進むと、前の段が消えて次の段が残る",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "進む" }));

    await waitFor(() => expect(canvas.getByText("次の段")).toBeVisible());
    await waitFor(() =>
      expect(canvas.queryByText("最初の段")).not.toBeInTheDocument(),
    );
  },
};

export const Leaving: Story = {
  name: "消えていく段は、押せず読み上げもされない",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getByText("最初の段");

    await userEvent.click(canvas.getByRole("button", { name: "進む" }));

    await expect(first.closest("[inert]")).not.toBeNull();
    await expect(
      canvas.queryByRole("button", { name: "進む" }),
    ).not.toBeInTheDocument();
  },
};

export const Back: Story = {
  name: "戻ると、前の段だけが残る",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "進む" }));

    await userEvent.click(await canvas.findByRole("button", { name: "戻る" }));

    await waitFor(() => expect(canvas.getByText("最初の段")).toBeVisible());
    await waitFor(() =>
      expect(canvas.queryByText("次の段")).not.toBeInTheDocument(),
    );
  },
};

export const ReducedMotion: Story = {
  name: "動きを減らす設定では、消える段も現れる段も横に動かない",
  decorators: [
    (Story) => (
      <MotionConfig reducedMotion="always">
        <Story />
      </MotionConfig>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getByText("最初の段");
    const restingLeft = first.getBoundingClientRect().left;

    await userEvent.click(canvas.getByRole("button", { name: "進む" }));

    const second = await canvas.findByText("次の段");
    await expect(second.getBoundingClientRect().left).toBe(restingLeft);
    await waitFor(() => expect(first).not.toBeInTheDocument());
  },
};
