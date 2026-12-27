import { Layer } from "effect";
import { InvitationLayer } from "./invitation/layer";
import { MailLayer } from "./mail/layer";
import { NotificationLayer } from "./notification/layer";
import { PdLayer } from "./pd/layer";
import { DbClientLive } from "./postgres/client";
import { RePdLayer } from "./repd/layer";
import { SupportLayer } from "./support/layer";
import { UserLayer } from "./user/layer";

export const AppLive = Layer.mergeAll(
  PdLayer,
  RePdLayer,
  UserLayer,
  InvitationLayer,
  NotificationLayer,
  MailLayer,
  SupportLayer,
).pipe(Layer.provide(DbClientLive));
