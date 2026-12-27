import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, waitFor } from "storybook/test";
import { stayAt } from "@/lib/navigation/stay-at";
import { SignedInRedirect } from "./signed-in-redirect";

const meta: Meta<typeof SignedInRedirect> = {
  title: "サインイン/SignedInRedirect",
  component: SignedInRedirect,
  args: { loadPage: fn() },
};

export default meta;

type Story = StoryObj<typeof SignedInRedirect>;

export const SignedIn: Story = {
  name: "ログイン済みの人は、ホームへ送る",
  args: { fetchSignedInUserId: fn(async () => "user_a") },
  play: async () => {
    await waitFor(() => expect(getRouter().replace).toHaveBeenCalledWith("/"));
  },
};

export const SignedInButStuck: Story = {
  name: "ログイン済みの人がホームへ移れなければ、全体を読み込む",
  beforeEach: () => stayAt("/signin"),
  args: { fetchSignedInUserId: fn(async () => "user_a") },
  play: async ({ args }) => {
    await waitFor(() => expect(args.loadPage).toHaveBeenCalledWith("/"));
  },
};

export const InvalidCookie: Story = {
  name: "無効な cookie が残っているだけの人は、ログイン画面に留める",
  args: { fetchSignedInUserId: fn(async () => null) },
  play: async ({ args }) => {
    await waitFor(() => expect(args.fetchSignedInUserId).toHaveReturned());
    await expect(getRouter().replace).not.toHaveBeenCalled();
  },
};

export const Offline: Story = {
  name: "確かめられないときは、ログイン画面に留める",
  args: {
    fetchSignedInUserId: fn(() => Promise.reject(new Error("offline"))),
  },
  play: async ({ args }) => {
    await waitFor(() => expect(args.fetchSignedInUserId).toHaveReturned());
    await expect(getRouter().replace).not.toHaveBeenCalled();
  },
};
