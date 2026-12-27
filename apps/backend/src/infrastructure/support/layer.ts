import { Layer } from "effect";
import { SupportRegistrantDirectoryLive } from "../postgres/support-registrant";
import { SupportNotifyAddressLive } from "./notify-address";

export const SupportLayer = Layer.mergeAll(
  SupportRegistrantDirectoryLive,
  SupportNotifyAddressLive,
);
