import { getApiErrorStatus } from "@/lib/api-error";
import { type ErrorDisplay, errorDisplay } from "@/lib/error-message";

export const invitationErrorDisplay = (error: unknown): ErrorDisplay => {
  switch (getApiErrorStatus(error)) {
    case 429:
      return {
        kind: "retryable",
        message: "操作の回数が多すぎます。時間をおいて再試行してください。",
      };
    case 502:
      return {
        kind: "retryable",
        message:
          "招待メールを送信できませんでした。時間をおいて再試行してください。",
      };
    default:
      return errorDisplay(error);
  }
};
