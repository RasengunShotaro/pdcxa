import { Data } from "effect";
import type { メールの種類 } from "./mail/sender";

export class DatabaseError extends Data.TaggedError("DatabaseError")<{
  message: string;
  code?: string;
  constraint?: string;
}> {}

export class StorageError extends Data.TaggedError("StorageError")<{
  message: string;
}> {}

export class ClerkError extends Data.TaggedError("ClerkError")<{
  message: string;
  status?: number;
  code?: string;
}> {}

export class QuotedPdNotFoundError extends Data.TaggedError(
  "QuotedPdNotFoundError",
)<{
  quotedPdId: string;
}> {}

export class MentionTargetsUnavailableError extends Data.TaggedError(
  "MentionTargetsUnavailableError",
)<{
  message: string;
}> {}

export class TooManySearchesError extends Data.TaggedError(
  "TooManySearchesError",
)<{
  userId: string;
}> {}

export class MailSendError extends Data.TaggedError("MailSendError")<{
  message: string;
}> {}

export class TooManyMailRequestsError extends Data.TaggedError(
  "TooManyMailRequestsError",
)<{
  kind: メールの種類;
}> {}

export class UserNotFoundError extends Data.TaggedError("UserNotFoundError")<{
  userName: string;
}> {}

export class CurrentUserNotFoundError extends Data.TaggedError(
  "CurrentUserNotFoundError",
)<{
  userId: string;
}> {}

export class InvalidProfileError extends Data.TaggedError(
  "InvalidProfileError",
)<{
  field: "displayName" | "userName";
}> {}

export class UserNameTakenError extends Data.TaggedError("UserNameTakenError")<{
  userName: string;
}> {}

export class InvalidAvatarError extends Data.TaggedError("InvalidAvatarError")<{
  reason: "too-large" | "unsupported-format";
}> {}
