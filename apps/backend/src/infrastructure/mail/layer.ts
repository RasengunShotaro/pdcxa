import { Layer } from "effect";
import { MailLedgerLive } from "../postgres/mail-ledger";
import { MailSenderLive } from "./resend-sender";

export const MailLayer = Layer.mergeAll(MailSenderLive, MailLedgerLive);
