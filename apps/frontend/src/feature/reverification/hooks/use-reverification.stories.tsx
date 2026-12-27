import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useEffect, useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { Button } from "@/components/ui/button";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import type { SignInFlow } from "@/lib/auth/sign-in-flow";
import { ForcedSignOutGate } from "../components/forced-sign-out-gate";
import { ReverificationDialog } from "../components/reverification-dialog";
import {
  本人と確認できない人のログアウト,
  本人確認の途中の印,
} from "../forced-sign-out";
import { useReverification } from "./use-reverification";
import type { FetchSignedInUserId } from "./use-signed-in-user-id";

interface GuardedActionProps {
  action: () => Promise<"saved" | "notFresh">;
  fetchSignedInUserId: FetchSignedInUserId;
  signOutUnverifiedUser: (userId: string | null) => void;
}

const flow: SignInFlow = {
  signInWithPasskey: async () => ({ ok: true }),
  sendCode: async () => ({ ok: true }),
  signInWithCode: async () => ({ ok: true }),
};

function GuardedAction({
  action,
  fetchSignedInUserId,
  signOutUnverifiedUser,
}: GuardedActionProps) {
  const [result, setResult] = useState("未実行");
  const { run, dialog } = useReverification({
    currentUserId: "user_a",
    flow,
    fetchSignedInUserId,
    signOutUnverifiedUser,
  });

  const start = async () =>
    setResult(
      await run({
        操作: action,
        再確認が要るか: (value) => value === "notFresh",
      }),
    );

  return (
    <>
      <Button onClick={start}>保存する</Button>
      <output>{result}</output>
      <ReverificationDialog
        {...dialog}
        email="taro@example.com"
        isPasskeyAvailable
      />
    </>
  );
}

const LEAVE_EVENT = "story:leave";

function LeavablePage(props: GuardedActionProps) {
  const [hasLeft, setHasLeft] = useState(false);
  useEffect(() => {
    const leave = () => setHasLeft(true);
    window.addEventListener(LEAVE_EVENT, leave);
    return () => window.removeEventListener(LEAVE_EVENT, leave);
  }, []);
  return hasLeft ? <p>別の画面</p> : <GuardedAction {...props} />;
}

const anActionNeedingCheck = () =>
  fn<() => Promise<"saved" | "notFresh">>()
    .mockResolvedValueOnce("notFresh")
    .mockResolvedValue("saved");

const meta: Meta<typeof GuardedAction> = {
  title: "本人確認/操作の再確認",
  component: GuardedAction,
  args: {
    fetchSignedInUserId: async () => "user_a",
    signOutUnverifiedUser: fn(),
  },
  beforeEach: () => {
    パスキーの印.消す();
    本人と確認できない人のログアウト.reset();
    return () => {
      パスキーの印.消す();
      本人と確認できない人のログアウト.reset();
    };
  },
};

export default meta;

type Story = StoryObj<typeof GuardedAction>;

const startAndVerify = async () => {
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  await userEvent.click(
    await screen.findByRole("button", { name: "パスキーで確認する" }),
  );
};

export const SamePerson: Story = {
  name: "本人だと確かめられると、止まっていた操作を続ける",
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  play: async ({ args }) => {
    await startAndVerify();

    await expect(await screen.findByText("saved")).toBeInTheDocument();
    await expect(args.action).toHaveBeenCalledTimes(2);
    await expect(args.signOutUnverifiedUser).not.toHaveBeenCalled();
    await expect(パスキーの印.ある()).toBe(true);
    await expect(本人確認の途中の印.read()).toBeNull();
  },
};

export const DifferentPerson: Story = {
  name: "別の人のパスキーだと、操作をせずにログアウトする",
  args: { fetchSignedInUserId: async () => "user_b" },
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  play: async ({ args }) => {
    await startAndVerify();

    await expect(await screen.findByText("different-user")).toBeInTheDocument();
    await expect(args.action).toHaveBeenCalledTimes(1);
    await expect(args.signOutUnverifiedUser).toHaveBeenCalledOnce();
    await expect(args.signOutUnverifiedUser).toHaveBeenCalledWith("user_b");
    await expect(パスキーの印.ある()).toBe(false);
  },
};

export const UnidentifiedThenClosed: Story = {
  name: "誰か分からないまま閉じると、操作をせずにログアウトする",
  args: { fetchSignedInUserId: () => Promise.reject(new Error("offline")) },
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  play: async ({ args }) => {
    await startAndVerify();
    await screen.findByRole("alert");
    await expect(本人確認の途中の印.read()).toBe("user_a");

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(args.signOutUnverifiedUser).toHaveBeenCalledOnce(),
    );
    await expect(args.signOutUnverifiedUser).toHaveBeenCalledWith(null);
    await expect(args.action).toHaveBeenCalledTimes(1);
  },
};

export const UnidentifiedThenLeft: Story = {
  name: "誰か分からないまま別の画面へ移っても、ログアウトする",
  args: { fetchSignedInUserId: () => Promise.reject(new Error("offline")) },
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  render: (args) => <LeavablePage {...args} />,
  play: async ({ args }) => {
    await startAndVerify();
    await screen.findByRole("alert");

    window.dispatchEvent(new Event(LEAVE_EVENT));

    await waitFor(() =>
      expect(args.signOutUnverifiedUser).toHaveBeenCalledOnce(),
    );
    await expect(args.signOutUnverifiedUser).toHaveBeenCalledWith(null);
  },
};

export const DifferentPersonSignOutFails: Story = {
  name: "別の人だと分かりログアウトにも失敗すると、ログアウトするしか選べない",
  args: {
    fetchSignedInUserId: async () => "user_b",
    signOutUnverifiedUser: (userId) =>
      void 本人と確認できない人のログアウト.start({
        userId,
        signOut: () => Promise.reject(new Error("offline")),
      }),
  },
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
    return () => 本人と確認できない人のログアウト.reset();
  },
  render: (args) => (
    <>
      <GuardedAction {...args} />
      <ForcedSignOutGate />
    </>
  ),
  play: async ({ args }) => {
    await startAndVerify();

    await expect(
      await screen.findByRole("button", { name: "もう一度ログアウトする" }),
    ).toBeEnabled();
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));
    await expect(screen.getAllByRole("button")).toHaveLength(1);
    await expect(args.action).toHaveBeenCalledTimes(1);
  },
};

export const Cancelled: Story = {
  name: "確かめずに閉じると、ログインしたまま操作だけをやめる",
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  play: async ({ args }) => {
    await userEvent.click(screen.getByRole("button", { name: "保存する" }));
    await screen.findByRole("button", { name: "パスキーで確認する" });

    await userEvent.keyboard("{Escape}");

    await expect(await screen.findByText("cancelled")).toBeInTheDocument();
    await expect(args.action).toHaveBeenCalledTimes(1);
    await expect(args.signOutUnverifiedUser).not.toHaveBeenCalled();
  },
};
