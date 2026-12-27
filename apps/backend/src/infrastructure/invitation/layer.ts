import { Layer } from "effect";
import { InvitationRepositoryLive } from "../postgres/invitation-repo";
import { SignupPageLive } from "./signup-page";

export const InvitationLayer = Layer.mergeAll(
  InvitationRepositoryLive,
  SignupPageLive,
);
