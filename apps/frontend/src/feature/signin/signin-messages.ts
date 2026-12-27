import type { CodeSignInResult, SendCodeResult } from "@/lib/auth/sign-in-flow";
import type { SendSupportRequestResult } from "./types/support-request";

type FailureOf<T> = Extract<T, { ok: false; reason: string }>["reason"];

type SigninFailureReason =
  | FailureOf<SendCodeResult>
  | FailureOf<CodeSignInResult>
  | FailureOf<SendSupportRequestResult>
  | "passkey";

export interface SigninFailure {
  readonly severity: "warning" | "error";
  readonly message: string;
}

export const SIGNIN_FAILURE: Readonly<
  Record<SigninFailureReason, SigninFailure>
> = {
  passkey: {
    severity: "warning",
    message:
      "パスキーでログインできませんでした。もう一度試すか、メールのコードでログインしてください",
  },
  tooMany: {
    severity: "warning",
    message: "操作の回数が多すぎます。時間をおいて再試行してください",
  },
  offline: {
    severity: "warning",
    message:
      "通信できませんでした。インターネットの接続を確認して、もう一度お試しください",
  },
  unknown: {
    severity: "warning",
    message: "通信に失敗しました。再試行してください",
  },
  incorrectCode: {
    severity: "error",
    message: "コードが正しくありません。最新のメールのコードを入力してください",
  },
  tooManyAttempts: {
    severity: "error",
    message: "コードの入力回数が上限に達しました。コードを再送してください",
  },
};

export const CODE_SENT_MESSAGE =
  "登録があれば、コードを送りました。届かないときは、迷惑メールの確認か、時間をおいての再送をお試しください";

export const SUPPORT_ACCEPTED_MESSAGE =
  "受け付けました。登録があれば運営に届きます。急ぐときは、運営に直接ご連絡ください";
