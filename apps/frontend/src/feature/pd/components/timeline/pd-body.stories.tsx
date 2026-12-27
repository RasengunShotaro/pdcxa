import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { PdBody } from "./pd-body";

const MANY_LINES = Array.from({ length: 40 }, (_, i) => `${i + 1}行目`).join(
  "\n",
);

const meta: Meta<typeof PdBody> = {
  title: "ホーム/PdBody",
  component: PdBody,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="flex w-[36rem] flex-col gap-0.5">
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof PdBody>;

export const LongBody: Story = {
  name: "長い本文も折りたたまずに全文を出す",
  args: { content: MANY_LINES, mentions: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const body = canvas.getByText(/40行目/);

    await expect(body.scrollHeight).toBe(body.clientHeight);
  },
};

export const ShortBody: Story = {
  name: "短い本文をそのまま出す",
  args: { content: "今日学んだことを共有します", mentions: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("今日学んだことを共有します")).toBeVisible();
  },
};

export const MentionLinksToProfile: Story = {
  name: "メンションは今の ID でプロフィールにつながる",
  args: {
    content: "ねえ@old さん、https://example.com/report を見て",
    mentions: [{ handle: "old", userId: "u-taro", userName: "new" }],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("link", { name: "@new" })).toHaveAttribute(
      "href",
      "/user/new",
    );
  },
};

export const UrlBesideMentionStaysLinked: Story = {
  name: "メンションのある本文でも URL はそのままリンクになる",
  args: {
    content: "@taro https://example.com/@taro を見て",
    mentions: [{ handle: "taro", userId: "u-taro", userName: "taro" }],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("link", { name: "https://example.com/@taro" }),
    ).toHaveAttribute("href", "https://example.com/@taro");
  },
};

export const UnknownMentionStaysText: Story = {
  name: "相手が分からない @ID はただの文字のまま出す",
  args: { content: "@ghost さん、いますか", mentions: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("@ghost さん、いますか")).toBeVisible();
    await expect(canvas.queryByRole("link")).not.toBeInTheDocument();
  },
};
