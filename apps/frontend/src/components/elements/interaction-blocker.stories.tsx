import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { Button } from "@/components/ui/button";
import { InteractionBlocker } from "./interaction-blocker";

const onSave = fn();

function BlockablePage() {
  const [isBlocked, setIsBlocked] = useState(false);
  const blockForAWhile = () => {
    setIsBlocked(true);
    window.addEventListener("story:release", () => setIsBlocked(false), {
      once: true,
    });
  };
  return (
    <>
      <Button onClick={blockForAWhile}>確認する</Button>
      <Button onClick={onSave}>保存する</Button>
      <InteractionBlocker label="確認しています" open={isBlocked} />
    </>
  );
}

const meta: Meta<typeof InteractionBlocker> = {
  title: "共通/InteractionBlocker",
  component: InteractionBlocker,
  beforeEach: () => {
    onSave.mockClear();
  },
  render: () => <BlockablePage />,
};

export default meta;

type Story = StoryObj<typeof InteractionBlocker>;

const elementAtCenterOf = (target: HTMLElement) => {
  const { left, top, width, height } = target.getBoundingClientRect();
  return document.elementFromPoint(left + width / 2, top + height / 2);
};

export const BlocksUntilReleased: Story = {
  name: "止めている間は押すこともキーで選ぶこともできず、終わると元の場所に戻る",
  play: async () => {
    const start = screen.getByRole("button", { name: "確認する" });
    const save = screen.getByRole("button", { name: "保存する" });

    await userEvent.click(start);
    await screen.findByRole("dialog", { name: "確認しています" });
    await expect(save).not.toContainElement(
      document.querySelector<HTMLElement>(":focus"),
    );
    await expect(elementAtCenterOf(save)).not.toBe(save);
    await userEvent.keyboard("{Tab}{Enter}{Escape}");
    await expect(onSave).not.toHaveBeenCalled();
    await expect(screen.getByRole("dialog")).toBeInTheDocument();

    window.dispatchEvent(new Event("story:release"));
    await waitFor(() => expect(start).toHaveFocus());
    await expect(elementAtCenterOf(save)).toBe(save);
  },
};
