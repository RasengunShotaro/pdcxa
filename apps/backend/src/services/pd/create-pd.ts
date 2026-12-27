import { DateTime, Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { PdRepository } from "#/domain/pd/repository";
import { StorageService } from "#/domain/storage/service";
import { 本文のメンション先を決める } from "../mention/resolve-mentions";
import { 引用元のPDを確かめる } from "./verify-quoted-pd";

export const PDを作成する = ({
  content,
  image,
  quotedPdId,
}: {
  readonly content: string;
  readonly image?: File;
  readonly quotedPdId?: string;
}) =>
  Effect.gen(function* () {
    const repo = yield* PdRepository;
    const storage = yield* StorageService;
    const { userId } = yield* AuthContext;
    const 引用元 = yield* 引用元のPDを確かめる(quotedPdId);
    const mentions = yield* 本文のメンション先を決める(content);

    const imageFileName = image
      ? yield* storage.画像を圧縮してアップロードする({ image, userId })
      : null;
    const createdAt = yield* DateTime.nowAsDate;

    const created = yield* repo.作成する({
      content,
      userId,
      createdAt,
      imageFileName,
      quotedPdId: 引用元,
      mentions,
    });

    return { ...created, isMyPd: true, isBookmarked: false };
  });
