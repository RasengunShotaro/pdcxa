import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, userEvent } from "storybook/test";
import { LoginScene } from "./login-scene";
import { LoginSheet } from "./login-sheet";

const meta: Meta<typeof LoginScene> = {
  title: "サインイン/LoginScene",
  component: LoginScene,
  parameters: { layout: "fullscreen" },
  args: {
    children: (
      <LoginSheet description="メールに届く確認コードで" title="ログイン">
        <p>フォームがここに入る</p>
      </LoginSheet>
    ),
  },
};

export default meta;

type Story = StoryObj<typeof LoginScene>;

export const ThemeButtonIsClickable: Story = {
  name: "配色の切り替えのボタンを、見えている場所のクリックで開ける",
  play: async () => {
    const button = screen.getByRole("button", { name: "テーマを切り替える" });
    const { left, top, width, height } = button.getBoundingClientRect();
    const clicked = document.elementFromPoint(
      left + width / 2,
      top + height / 2,
    );
    await expect(button).toContainElement(
      clicked instanceof HTMLElement ? clicked : null,
    );

    await userEvent.click(button);

    await expect(
      await screen.findByRole("menuitemradio", { name: "ダーク" }),
    ).toBeInTheDocument();
  },
};
