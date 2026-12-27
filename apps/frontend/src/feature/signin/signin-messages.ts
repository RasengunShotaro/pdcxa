import type { Failure } from "@/components/elements/action-feedback";
import type { CodeSignInResult, SendCodeResult } from "@/lib/auth/sign-in-flow";
import type { SendSupportRequestResult } from "./types/support-request";

type FailureOf<T> = Extract<T, { ok: false; reason: string }>["reason"];

type SigninFailureReason =
  | FailureOf<SendCodeResult>
  | FailureOf<CodeSignInResult>
  | FailureOf<SendSupportRequestResult>
  | "passkey";

export type SigninFailure = Failure;

export const SIGNIN_FAILURE: Readonly<
  Record<SigninFailureReason, SigninFailure>
> = {
  passkey: {
    severity: "warning",
    message:
      "パスキーでログインできませんでした。もう一度試すか、メールの確認コードでログインしてください。",
  },
  tooMany: {
    severity: "warning",
    message: "操作の回数が多すぎます。時間をおいて再試行してください。",
  },
  offline: {
    severity: "warning",
    message:
      "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
  },
  unknown: {
    severity: "warning",
    message: "通信に失敗しました。時間をおいて再試行してください。",
  },
  incorrectCode: {
    severity: "error",
    message:
      "確認コードが正しくありません。最新のメールに記載されたコードを入力してください。",
  },
  tooManyAttempts: {
    severity: "error",
    message:
      "確認コードの入力回数が上限に達しました。確認コードを再送してください。",
  },
};

export const CODE_SENT_MESSAGE =
  "登録済みのメールアドレスの場合は、確認コードを送信しました。届かないときは、迷惑メールフォルダを確認するか、時間をおいて再送してください。";

export const SUPPORT_ACCEPTED_MESSAGE =
  "お問い合わせを受け付けました。登録済みのメールアドレスの場合は、運営に届きます。お急ぎの場合は、運営に直接ご連絡ください。";
