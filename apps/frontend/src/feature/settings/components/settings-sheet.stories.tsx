import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ThemeProvider } from "next-themes";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { SettingsSheet } from "./settings-sheet";

const meta: Meta<typeof SettingsSheet> = {
  title: "設定/SettingsSheet",
  component: SettingsSheet,
  args: { open: true, onOpenChange: () => {}, onOpenProfile: () => {} },
  decorators: [
    (Story) => (
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        storageKey="storybook-settings-theme"
      >
        <Story />
      </ThemeProvider>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof SettingsSheet>;

export const ScrollsOnShortScreen: Story = {
  name: "縦に短いスマホでは、見出しと閉じるボタンを残したまま、ログアウトまでスクロールできる",
  parameters: {
    viewport: {
      options: {
        shortPhone: {
          name: "縦に短いスマホ",
          styles: { width: "375px", height: "560px" },
          type: "mobile",
        },
      },
    },
  },
  globals: { viewport: { value: "shortPhone" } },
  play: async () => {
    const body = within(document.body);
    const sheet = await body.findByRole("dialog", { name: "設定" });
    const close = within(sheet).getByRole("button", { name: "Close" });
    const logout = body.getByRole("button", { name: "ログアウト" });
    await expect(logout.getBoundingClientRect().bottom).toBeGreaterThan(
      sheet.getBoundingClientRect().bottom,
    );

    for (const element of sheet.querySelectorAll<HTMLElement>("*")) {
      element.scrollTop = element.scrollHeight;
    }
    sheet.scrollTop = sheet.scrollHeight;

    await waitFor(() => {
      const sheetRect = sheet.getBoundingClientRect();
      expect(logout.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        sheetRect.bottom,
      );
      expect(close.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        sheetRect.top,
      );
    });
  },
};

export const ReduceTransparency: Story = {
  name: "透明度を下げるをオンにすると、ガラスが不透明な面に変わる",
  play: async () => {
    const body = within(document.body);
    window.localStorage.removeItem("pdcxa:appearance");

    await userEvent.click(
      await body.findByRole("switch", { name: "透明度を下げる" }),
    );

    await waitFor(() =>
      expect(
        document.documentElement.classList.contains("reduce-transparency"),
      ).toBe(true),
    );
    await userEvent.click(body.getByRole("switch", { name: "透明度を下げる" }));
  },
};

export const SwitchShowsState: Story = {
  name: "視差効果を減らすをオンにすると、スイッチがオンの状態になる",
  play: async () => {
    const body = within(document.body);
    window.localStorage.removeItem("pdcxa:appearance");
    const toggle = await body.findByRole("switch", {
      name: "視差効果を減らす",
    });

    await userEvent.click(toggle);

    await waitFor(() => expect(toggle).toHaveAttribute("aria-checked", "true"));
    await userEvent.click(toggle);
  },
};

export const SelectsTheme: Story = {
  name: "ダークを選ぶと、テーマがダークに切り替わる",
  play: async () => {
    const body = within(document.body);

    await userEvent.click(await body.findByRole("radio", { name: "ダーク" }));

    await waitFor(() =>
      expect(body.getByRole("radio", { name: "ダーク" })).toBeChecked(),
    );
    await userEvent.click(body.getByRole("radio", { name: "ライト" }));
  },
};

export const SelectsBackdrop: Story = {
  name: "背景に無地を選ぶと、選んだ背景が無地に切り替わる",
  play: async () => {
    const body = within(document.body);
    window.localStorage.removeItem("pdcxa:appearance");

    await userEvent.click(await body.findByRole("radio", { name: "無地" }));

    await waitFor(() =>
      expect(body.getByRole("radio", { name: "無地" })).toBeChecked(),
    );
    await userEvent.click(body.getByRole("radio", { name: "空" }));
  },
};

export const BackdropDefault: Story = {
  name: "背景を選ぶ前は、空の背景が選ばれている",
  play: async () => {
    const body = within(document.body);
    window.localStorage.removeItem("pdcxa:appearance");

    await waitFor(() =>
      expect(body.getByRole("radio", { name: "空" })).toBeChecked(),
    );
  },
};

const 表示の設定を入れ直す = (saved: string | null) => {
  if (saved === null) {
    window.localStorage.removeItem("pdcxa:appearance");
  } else {
    window.localStorage.setItem("pdcxa:appearance", saved);
  }
  window.dispatchEvent(new Event("pdcxa:appearance-change"));
};

export const BackdropSpeedDefault: Story = {
  name: "背景の速さは、選ぶ前は普通になっていて、静止・普通・CRAZY の目安が並ぶ",
  play: async () => {
    const body = within(document.body);
    表示の設定を入れ直す(null);

    const slider = await body.findByRole("slider", { name: "背景の速さ" });

    await waitFor(() =>
      expect(slider).toHaveAttribute("aria-valuetext", "普通（1 倍）"),
    );
    await waitFor(() => expect(body.getByText("静止")).toBeVisible());
    await waitFor(() => expect(body.getByText("CRAZY")).toBeVisible());
  },
};

export const BackdropSpeedToCrazy: Story = {
  name: "背景の速さを右端まで動かすと、CRAZY の速さになる",
  play: async () => {
    const body = within(document.body);
    表示の設定を入れ直す(null);
    const slider = await body.findByRole("slider", { name: "背景の速さ" });

    slider.focus();
    await userEvent.keyboard("{End}");

    await waitFor(() =>
      expect(slider).toHaveAttribute("aria-valuetext", "CRAZY（1440 倍）"),
    );
  },
};

export const BackdropSpeedStepsWithKeyboard: Story = {
  name: "普通の位置で右矢印を押すと、普通より少し速くなる",
  play: async () => {
    const body = within(document.body);
    表示の設定を入れ直す(null);
    const slider = await body.findByRole("slider", { name: "背景の速さ" });

    slider.focus();
    await userEvent.keyboard("{ArrowRight}");

    await waitFor(() =>
      expect(slider).toHaveAttribute("aria-valuetext", "約 2 倍"),
    );
    表示の設定を入れ直す(null);
  },
};

export const BackdropSpeedSaved: Story = {
  name: "背景の速さを左端まで動かすと、静止として覚えておく",
  play: async () => {
    const body = within(document.body);
    表示の設定を入れ直す(null);
    const slider = await body.findByRole("slider", { name: "背景の速さ" });

    slider.focus();
    await userEvent.keyboard("{Home}");

    await waitFor(() =>
      expect(window.localStorage.getItem("pdcxa:appearance")).toContain(
        '"backdropSpeed":0',
      ),
    );
    表示の設定を入れ直す(null);
  },
};

export const BackdropSpeedLockedByReduceMotion: Story = {
  name: "視差効果を減らすがオンのあいだは、背景の速さを変えられず、その理由が出る",
  play: async () => {
    const body = within(document.body);
    表示の設定を入れ直す('{"reduceMotion":true}');

    const slider = await body.findByRole("slider", { name: "背景の速さ" });

    await waitFor(() => expect(slider).toHaveAttribute("data-disabled"));
    await waitFor(() =>
      expect(
        body.getByText("視差効果を減らすがオンのあいだは、空は止まっています"),
      ).toBeVisible(),
    );
    表示の設定を入れ直す(null);
  },
};

export const BackdropSpeedHiddenOnPlain: Story = {
  name: "背景が無地のときは、背景の速さを出さない",
  play: async () => {
    const body = within(document.body);
    表示の設定を入れ直す('{"backdrop":"plain"}');

    await body.findByRole("radio", { name: "無地" });

    await waitFor(() =>
      expect(
        body.queryByRole("slider", { name: "背景の速さ" }),
      ).not.toBeInTheDocument(),
    );
    表示の設定を入れ直す(null);
  },
};

export const SelectsSkyBackdrop: Story = {
  name: "無地から空を選び直すと、選んだ背景が空に切り替わる",
  play: async () => {
    const body = within(document.body);
    window.localStorage.setItem("pdcxa:appearance", '{"backdrop":"plain"}');
    window.dispatchEvent(new Event("pdcxa:appearance-change"));

    await userEvent.click(await body.findByRole("radio", { name: "空" }));

    await waitFor(() =>
      expect(body.getByRole("radio", { name: "空" })).toBeChecked(),
    );
  },
};
