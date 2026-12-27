import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { useEffect, useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { Button } from "@/components/ui/button";
import { MOCK_USER_ID } from "@/lib/auth/mock-user";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import type { SignInFlow } from "@/lib/auth/sign-in-flow";
import { ForcedSignOutGate } from "../components/forced-sign-out-gate";
import { ReverificationDialog } from "../components/reverification-dialog";
import { SignedInUserGate } from "../components/signed-in-user-gate";
import {
  本人と確認できない人のログアウト,
  本人確認の途中の印,
} from "../forced-sign-out";
import { useReverification } from "./use-reverification";
import type { FetchSignedInUserId } from "./use-signed-in-user-id";

interface GuardedActionProps {
  action: () => Promise<"saved" | "notFresh">;
  flow?: SignInFlow;
  fetchSignedInUserId: FetchSignedInUserId;
  signOutUnverifiedUser: (userId: string | null) => void;
}

const okFlow: SignInFlow = {
  signInWithPasskey: async () => ({ ok: true }),
  sendCode: async () => ({ ok: true }),
  signInWithCode: async () => ({ ok: true }),
};

function GuardedAction({
  action,
  flow = okFlow,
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

const showLatest = fn();

const lostResponseFlow: SignInFlow = {
  signInWithPasskey: async () => ({ ok: false }),
  sendCode: async () => ({ ok: true }),
  signInWithCode: async () => ({ ok: false, reason: "offline" }),
};

const renderInApp: Story["render"] = (args) => (
  <>
    <ForcedSignOutGate fetchSignedInUserId={args.fetchSignedInUserId} />
    <SignedInUserGate
      fetchUser={async () => ({ id: MOCK_USER_ID, show: showLatest })}
      intervalMs={0}
    />
    <GuardedAction {...args} />
  </>
);

const comeBackOnce = async () => {
  showLatest.mockClear();
  window.dispatchEvent(new Event("blur"));
  window.dispatchEvent(new Event("focus"));
  await waitFor(() => expect(showLatest).toHaveBeenCalledOnce());
};

const closeAfterFailure = async () => {
  await screen.findByRole("alert");
  await userEvent.keyboard("{Escape}");
};

const failWithCodeAndClose = async () => {
  await userEvent.click(screen.getByRole("button", { name: "保存する" }));
  await userEvent.click(
    await screen.findByRole("button", { name: "メールの確認コードで確認する" }),
  );
  await userEvent.type(await screen.findByLabelText("確認コード"), "123456");
  await closeAfterFailure();
};

export const LostCodeResponseThenClosed: Story = {
  name: "確認コードの応答が届かずに別の人になっていたら、タブの確認が済んだ後に閉じてもログアウトする",
  args: { flow: lostResponseFlow, fetchSignedInUserId: async () => "user_b" },
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  render: renderInApp,
  play: async () => {
    await comeBackOnce();

    await failWithCodeAndClose();

    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith("/signin"),
    );
  },
};

export const FailedPasskeyThenClosed: Story = {
  name: "パスキーに失敗したのに別の人になっていたら、タブの確認が済んだ後に閉じてもログアウトする",
  args: { flow: lostResponseFlow, fetchSignedInUserId: async () => "user_b" },
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  render: renderInApp,
  play: async () => {
    await comeBackOnce();

    await startAndVerify();
    await closeAfterFailure();

    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith("/signin"),
    );
  },
};

export const FailedPasskeySamePerson: Story = {
  name: "パスキーに失敗して閉じても、元の人のままならログアウトせずに使える",
  args: { flow: lostResponseFlow },
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  render: renderInApp,
  play: async () => {
    await comeBackOnce();

    await startAndVerify();
    await closeAfterFailure();

    await waitFor(() => expect(本人確認の途中の印.read()).toBeNull());
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(getRouter().push).not.toHaveBeenCalled();
  },
};

export const FailedPasskeyUnconfirmed: Story = {
  name: "パスキーに失敗して閉じた後、誰か確認できなければ操作を止める",
  args: {
    flow: lostResponseFlow,
    fetchSignedInUserId: () => Promise.reject(new Error("offline")),
  },
  beforeEach: ({ args }) => {
    args.action = anActionNeedingCheck();
  },
  render: renderInApp,
  play: async () => {
    await comeBackOnce();

    await startAndVerify();
    await closeAfterFailure();

    await expect(
      await screen.findByText("ログイン中のアカウントを確認できませんでした"),
    ).toBeInTheDocument();
  },
};

const LOGOUT_TEXT = /ログアウト|本人確認ができませんでした$/;
const CHECKING_TEXT = "ログイン中のアカウントを確認しています";

const watchVisibleTexts = () => {
  const seen = new Set<string>();
  const record = () => {
    for (const element of document.querySelectorAll("h2, h3, p, button")) {
      if (!element.closest(".sr-only")) {
        seen.add(element.textContent ?? "");
      }
    }
  };
  const observer = new MutationObserver(record);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  return {
    stop: () => {
      record();
      observer.disconnect();
      return [...seen];
    },
  };
};

const createSlowReply = () => {
  const { promise, resolve } = Promise.withResolvers<string>();
  return { fetchSignedInUserId: () => promise, resolve };
};

const quickCheck = { reply: createSlowReply() };

export const QuickCheckShowsNothing: Story = {
  name: "パスキーを取り消した正しい人には、確認の間だけ操作を止め、ログアウトの文も確認の文も見せない",
  args: {
    flow: lostResponseFlow,
    fetchSignedInUserId: () => quickCheck.reply.fetchSignedInUserId(),
  },
  beforeEach: ({ args }) => {
    quickCheck.reply = createSlowReply();
    args.action = anActionNeedingCheck();
  },
  render: renderInApp,
  play: async () => {
    await comeBackOnce();
    await startAndVerify();
    await screen.findByRole("alert");
    const watching = watchVisibleTexts();

    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(本人と確認できない人のログアウト.read()).toBe("checking"),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "保存する" }),
      ).not.toBeInTheDocument(),
    );
    quickCheck.reply.resolve("user_a");
    await screen.findByRole("button", { name: "保存する" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    const seen = watching.stop();
    await expect(seen.filter((text) => LOGOUT_TEXT.test(text))).toEqual([]);
    await expect(seen).not.toContain(CHECKING_TEXT);
  },
};

const slowCheck = { reply: createSlowReply() };

export const SlowCheckTellsOnlyChecking: Story = {
  name: "確認に時間がかかったときは確認中だと伝え、閉じる間もログアウトの文を見せない",
  args: {
    flow: lostResponseFlow,
    fetchSignedInUserId: () => slowCheck.reply.fetchSignedInUserId(),
  },
  beforeEach: ({ args }) => {
    slowCheck.reply = createSlowReply();
    args.action = anActionNeedingCheck();
  },
  render: renderInApp,
  play: async () => {
    await comeBackOnce();
    await startAndVerify();
    await screen.findByRole("alert");
    const watching = watchVisibleTexts();

    await userEvent.keyboard("{Escape}");
    await screen.findByRole(
      "heading",
      { name: CHECKING_TEXT },
      { timeout: 5000 },
    );
    slowCheck.reply.resolve("user_a");
    await waitFor(() =>
      expect(screen.queryByText(CHECKING_TEXT)).not.toBeInTheDocument(),
    );

    await expect(
      watching.stop().filter((text) => LOGOUT_TEXT.test(text)),
    ).toEqual([]);
  },
};

const lateLogin = {
  reply: Promise.withResolvers<{ ok: false }>(),
  signedInUserId: "user_a",
};

export const LostResponseAfterLeaving: Story = {
  name: "応答を待つ間に別の画面へ移り、その後で別の人になっていたら、その場でログアウトする",
  args: {
    flow: {
      ...lostResponseFlow,
      signInWithPasskey: () => lateLogin.reply.promise,
    },
    fetchSignedInUserId: async () => lateLogin.signedInUserId,
  },
  beforeEach: ({ args }) => {
    lateLogin.reply = Promise.withResolvers<{ ok: false }>();
    lateLogin.signedInUserId = "user_a";
    args.action = anActionNeedingCheck();
  },
  render: (args) => (
    <>
      <ForcedSignOutGate fetchSignedInUserId={args.fetchSignedInUserId} />
      <LeavablePage {...args} />
    </>
  ),
  play: async () => {
    await startAndVerify();
    window.dispatchEvent(new Event(LEAVE_EVENT));
    await screen.findByText("別の画面");
    await waitFor(() => expect(本人確認の途中の印.read()).toBeNull());

    lateLogin.signedInUserId = "user_b";
    lateLogin.reply.resolve({ ok: false });

    await waitFor(() =>
      expect(getRouter().push).toHaveBeenCalledWith("/signin"),
    );
  },
};
