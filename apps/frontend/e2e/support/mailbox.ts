import { expect } from "playwright/test";
import * as v from "valibot";
import { APP_URL, MAILBOX_URL } from "./environment";
import { type Mail, mailSchema } from "./mail";

const fetchMails = async (to: string): Promise<Mail[]> => {
  const response = await fetch(MAILBOX_URL);
  const mails = v.parse(v.array(mailSchema), await response.json());
  return mails.filter((mail) => mail.to === to);
};

interface WaitForMailInput {
  readonly to: string;
  readonly pattern: RegExp;
  readonly after: number;
}

const waitForMail = async ({
  to,
  pattern,
  after,
}: WaitForMailInput): Promise<string> => {
  let found: string | undefined;
  await expect
    .poll(
      async () => {
        const mails = (await fetchMails(to)).slice(after);
        found = mails
          .map(({ text }) => pattern.exec(text)?.[0])
          .findLast((match) => match !== undefined);
        return found;
      },
      { message: `${to} にメールが届く` },
    )
    .toBeDefined();
  if (found === undefined) {
    throw new Error(`${to} にメールが届かない`);
  }
  return found;
};

interface ReceiveInput {
  readonly to: string;
  readonly send: () => Promise<void>;
}

const receive = async ({
  to,
  send,
  pattern,
}: ReceiveInput & { readonly pattern: RegExp }): Promise<string> => {
  const { length: after } = await fetchMails(to);
  await send();
  return waitForMail({ to, pattern, after });
};

export const receiveCode = (input: ReceiveInput): Promise<string> =>
  receive({ ...input, pattern: /(?<!\d)\d{6}(?!\d)/ });

export const receiveInvitationLink = (input: ReceiveInput): Promise<string> =>
  receive({ ...input, pattern: new RegExp(`${APP_URL}/signup\\?token=\\S+`) });

export const countMails = async (to: string): Promise<number> =>
  (await fetchMails(to)).length;
