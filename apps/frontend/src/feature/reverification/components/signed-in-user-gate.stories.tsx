import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor } from "storybook/test";
import { MOCK_USER_ID } from "@/lib/auth/mock-user";
import { SignedInUserGate } from "./signed-in-user-gate";

const reloadPage = fn();
const show = fn();

const meta: Meta<typeof SignedInUserGate> = {
  title: "本人確認/SignedInUserGate",
  component: SignedInUserGate,
  args: { reloadPage, intervalMs: 0 },
  beforeEach: () => {
    reloadPage.mockClear();
    show.mockClear();
  },
};

export default meta;

type Story = StoryObj<typeof SignedInUserGate>;

const タブに戻る = () => {
  window.dispatchEvent(new Event("blur"));
  window.dispatchEvent(new Event("focus"));
};

export const DifferentPerson: Story = {
  name: "タブに戻ったときに別の人へ替わっていれば、画面を読み込み直す",
  args: { fetchUser: async () => ({ id: "user_b", show }) },
  play: async () => {
    タブに戻る();

    await waitFor(() => expect(reloadPage).toHaveBeenCalledOnce());
    await expect(show).not.toHaveBeenCalled();
  },
};

export const SamePerson: Story = {
  name: "タブに戻ったときに同じ人のままなら、最新の情報を表示して続ける",
  args: { fetchUser: async () => ({ id: MOCK_USER_ID, show }) },
  play: async () => {
    タブに戻る();

    await waitFor(() => expect(show).toHaveBeenCalledOnce());
    await expect(reloadPage).not.toHaveBeenCalled();
  },
};
