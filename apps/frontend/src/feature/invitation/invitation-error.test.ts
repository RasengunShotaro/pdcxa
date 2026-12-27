import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-error";
import { invitationErrorDisplay } from "./invitation-error";

describe("invitationErrorDisplay", () => {
  it("招待の回数が上限を超えたときは、時間をおけば再試行できることを伝える", () => {
    const result = invitationErrorDisplay(new ApiError(429));

    expect(result).toEqual({
      kind: "retryable",
      message: "操作の回数が多すぎます。時間をおいて再試行してください。",
    });
  });

  it("招待メールを送信できなかったときは、送信の失敗だと伝える", () => {
    const result = invitationErrorDisplay(new ApiError(502));

    expect(result).toEqual({
      kind: "retryable",
      message:
        "招待メールを送信できませんでした。時間をおいて再試行してください。",
    });
  });

  it("ログインが切れているときは、ログインが必要だと伝える", () => {
    const result = invitationErrorDisplay(new ApiError(401));

    expect(result).toEqual({ kind: "auth", message: "ログインが必要です" });
  });
});
