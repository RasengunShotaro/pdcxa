import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ThemeProvider } from "next-themes";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { ColorModeSwitcher } from "./color-mode-switcher";

const meta: Meta<typeof ColorModeSwitcher> = {
  title: "共通/ColorModeSwitcher",
  component: ColorModeSwitcher,
  parameters: { layout: "centered" },
};
export default meta;

type Story = StoryObj<typeof ColorModeSwitcher>;

export const ShowsCurrentTheme: Story = {
  name: "メニューを開くと現在のテーマに選択の印が付いている",
  decorators: [
    (Story) => (
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        storageKey="storybook-color-mode-current"
        themes={["light", "dark", "legacy"]}
      >
        <Story />
      </ThemeProvider>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      canvas.getByRole("button", { name: "テーマを切り替える" }),
    );

    await waitFor(() =>
      expect(body.getByRole("menuitemradio", { name: "ライト" })).toBeChecked(),
    );
  },
};

export const SelectingThemeMovesCheck: Story = {
  name: "テーマを選ぶと次に開いたとき選んだテーマに選択の印が移る",
  decorators: [
    (Story) => (
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        storageKey="storybook-color-mode-select"
        themes={["light", "dark", "legacy"]}
      >
        <Story />
      </ThemeProvider>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole("button", { name: "テーマを切り替える" });

    await userEvent.click(trigger);
    await userEvent.click(
      await body.findByRole("menuitemradio", { name: "システム" }),
    );
    await userEvent.click(trigger);

    await waitFor(() =>
      expect(
        body.getByRole("menuitemradio", { name: "システム" }),
      ).toBeChecked(),
    );
  },
};

const STORAGE_KEY = "storybook-color-mode-icon";

const switcherIn = (theme: "light" | "dark" | "legacy"): Partial<Story> => ({
  beforeEach: () => {
    localStorage.setItem(STORAGE_KEY, theme);
    return () => {
      localStorage.removeItem(STORAGE_KEY);
      document.documentElement.classList.remove("light", "dark", "legacy");
    };
  },
  decorators: [
    (Story) => (
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        storageKey={STORAGE_KEY}
        themes={["light", "dark", "legacy"]}
      >
        <Story />
      </ThemeProvider>
    ),
  ],
});

const ICONS = ["sun", "moon", "landmark"] as const;

const shownIcons = () => {
  const trigger = screen.getByRole("button", { name: "テーマを切り替える" });
  return ICONS.filter((icon) => {
    const found = trigger.querySelector(`.lucide-${icon}`);
    return found !== null && getComputedStyle(found).display !== "none";
  });
};

export const LightIcon: Story = {
  ...switcherIn("light"),
  name: "ライトでは太陽だけを見せる",
  play: () => waitFor(() => expect(shownIcons()).toEqual(["sun"])),
};

export const DarkIcon: Story = {
  ...switcherIn("dark"),
  name: "ダークでは月だけを見せる",
  play: () => waitFor(() => expect(shownIcons()).toEqual(["moon"])),
};

export const LegacyIcon: Story = {
  ...switcherIn("legacy"),
  name: "以前の配色では建物だけを見せる",
  play: () => waitFor(() => expect(shownIcons()).toEqual(["landmark"])),
};

export const SameMarkupInAnyTheme: Story = {
  ...switcherIn("dark"),
  name: "配色を知らないサーバーでも同じ内容を出せるよう、配色で中身を変えない",
  play: async () => {
    const trigger = screen.getByRole("button", { name: "テーマを切り替える" });
    const inDark = trigger.innerHTML;

    await userEvent.click(trigger);
    await userEvent.click(
      await screen.findByRole("menuitemradio", { name: "ライト" }),
    );
    await waitFor(() => expect(shownIcons()).toEqual(["sun"]));

    await expect(trigger.innerHTML).toBe(inDark);
  },
};
