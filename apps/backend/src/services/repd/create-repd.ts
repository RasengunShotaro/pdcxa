import { DateTime, Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { RePdRepository } from "#/domain/repd/repository";
import { 本文のメンション先を決める } from "../mention/resolve-mentions";

export const RePDを作成する = ({
  pdId,
  content,
}: {
  readonly pdId: string;
  readonly content: string;
}) =>
  Effect.gen(function* () {
    const repo = yield* RePdRepository;
    const { userId } = yield* AuthContext;
    const mentions = yield* 本文のメンション先を決める(content);
    const createdAt = yield* DateTime.nowAsDate;
    yield* repo.作成する({
      pdId,
      content,
      userId,
      createdAt,
      mentions,
    });
  });
