import { describe, expect, it } from "vitest";
import type { CodeSignInResult, SignInFlow } from "@/lib/auth/sign-in-flow";
import { 途中の印を残してログインする } from "./guarded-sign-in";

interface FlowInput {
  readonly hasMark?: boolean;
  readonly isPasskeyAccepted?: boolean;
  readonly codeResult?: CodeSignInResult;
}

const createFlow = ({
  hasMark = false,
  isPasskeyAccepted = true,
  codeResult = { ok: true },
}: FlowInput) => {
  const events: string[] = [];
  const flow: SignInFlow = {
    signInWithPasskey: async () => {
      events.push("パスキー");
      return { ok: isPasskeyAccepted };
    },
    sendCode: async () => {
      events.push("送信");
      return { ok: true };
    },
    signInWithCode: async () => {
      events.push("確認コード");
      return codeResult;
    },
  };
  const guarded = 途中の印を残してログインする({
    flow,
    印がある: () => hasMark,
    印を残す: () => events.push("残す"),
    印を消す: () => events.push("消す"),
    残った印を確かめる: () => events.push("確かめる"),
  });
  return { guarded, events };
};

const INPUT = { email: "taro@example.com", code: "123456" };

describe("本人確認のためのログイン", () => {
  it("パスキーで成功したら、待つ間にほかのタブが消しても残るよう印を残し直す", async () => {
    const { guarded, events } = createFlow({});

    await guarded.signInWithPasskey();

    expect(events).toEqual(["残す", "パスキー", "残す"]);
  });

  it("パスキーに失敗したら、印を残し直して確かめる", async () => {
    const { guarded, events } = createFlow({ isPasskeyAccepted: false });

    await guarded.signInWithPasskey();

    expect(events).toEqual(["残す", "パスキー", "残す", "確かめる"]);
  });

  it("確認コードで成功したら、待つ間にほかのタブが消しても残るよう印を残し直す", async () => {
    const { guarded, events } = createFlow({});

    await guarded.signInWithCode(INPUT);

    expect(events).toEqual(["残す", "確認コード", "残す"]);
  });

  it("確認コードが違ったら、ログインしていないので印を消す", async () => {
    const { guarded, events } = createFlow({
      codeResult: { ok: false, reason: "incorrectCode" },
    });

    await guarded.signInWithCode(INPUT);

    expect(events).toEqual(["残す", "確認コード", "消す"]);
  });

  it("前から印があったら、確認コードが違っても消さずに確かめる", async () => {
    const { guarded, events } = createFlow({
      hasMark: true,
      codeResult: { ok: false, reason: "incorrectCode" },
    });

    await guarded.signInWithCode(INPUT);

    expect(events).toEqual(["残す", "確認コード", "確かめる"]);
  });

  it("通信が切れてログインできたか分からないなら、印を残し直して確かめる", async () => {
    const { guarded, events } = createFlow({
      codeResult: { ok: false, reason: "offline" },
    });

    await guarded.signInWithCode(INPUT);

    expect(events).toEqual(["残す", "確認コード", "残す", "確かめる"]);
  });

  it("確認コードのメールを頼むだけでは、印を残さない", async () => {
    const { guarded, events } = createFlow({});

    await guarded.sendCode("taro@example.com");

    expect(events).toEqual(["送信"]);
  });
});
