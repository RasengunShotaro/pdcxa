import { Layer } from "effect";
import { UserDirectoryLive } from "../postgres/user-directory";

export const UserLayer = Layer.mergeAll(UserDirectoryLive);
