import type { Context } from "hono";
import type { 応答の後に行う } from "./after-response";

export const 応答の後の預け先 = (
  c: Pick<Context, "executionCtx">,
): 応答の後に行う => {
  try {
    const { executionCtx } = c;
    return (処理) => executionCtx.waitUntil(処理);
  } catch {
    // Workers の外では、hono が executionCtx を読んだだけで例外を投げる
    return () => {};
  }
};
