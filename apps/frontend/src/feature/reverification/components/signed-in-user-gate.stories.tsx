import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, waitFor } from "storybook/test";
import { MOCK_USER_ID } from "@/lib/auth/mock-user";
import {
  本人と確認できない人のログアウト,
  本人確認の途中の印,
} from "../forced-sign-out";
import { 開いている本人確認 } from "../open-reverification";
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
    return () => {
      開いている本人確認.close();
      本人と確認できない人のログアウト.reset();
    };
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

export const DuringReverification: Story = {
  name: "本人確認の画面が開いている間は読み込み直さず、閉じた後に確認する",
  args: { fetchUser: async () => ({ id: "user_b", show }) },
  play: async () => {
    開いている本人確認.open();
    タブに戻る();
    await expect(reloadPage).not.toHaveBeenCalled();

    開いている本人確認.close();

    await waitFor(() => expect(reloadPage).toHaveBeenCalledOnce());
  },
};

export const DifferentPersonAfterReverification: Story = {
  name: "本人確認の途中で別の人になったと分かったら、読み込み直さずにログアウトする",
  args: { fetchUser: async () => ({ id: "user_b", show }) },
  play: async () => {
    本人確認の途中の印.write(MOCK_USER_ID);

    タブに戻る();

    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith("/signin"),
    );
    await expect(reloadPage).not.toHaveBeenCalled();
  },
};

export const SamePersonAfterReverification: Story = {
  name: "本人確認の途中の印があっても、タブに戻って元の人だと分かれば消す",
  args: { fetchUser: async () => ({ id: MOCK_USER_ID, show }) },
  play: async () => {
    本人確認の途中の印.write(MOCK_USER_ID);

    タブに戻る();

    await waitFor(() => expect(本人確認の途中の印.read()).toBeNull());
  },
};

export const SamePersonDuringReverification: Story = {
  name: "本人確認の画面が開いている間は、タブに戻っても途中の印を消さない",
  args: { fetchUser: async () => ({ id: MOCK_USER_ID, show }) },
  play: async () => {
    開いている本人確認.open();
    本人確認の途中の印.write(MOCK_USER_ID);

    タブに戻る();

    await expect(本人確認の途中の印.read()).toBe(MOCK_USER_ID);
    await expect(show).not.toHaveBeenCalled();
  },
};
