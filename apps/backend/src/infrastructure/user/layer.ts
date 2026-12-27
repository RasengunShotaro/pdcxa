import { Layer } from "effect";
import { UserDirectoryLive } from "../postgres/user-directory";
import { UserRepositoryLive } from "../postgres/user-repo";
import { AvatarStorageLive } from "../r2/avatar-storage";

export const UserLayer = Layer.mergeAll(
  UserDirectoryLive,
  UserRepositoryLive,
  AvatarStorageLive,
);
