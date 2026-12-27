export const 招待の有効日数 = 30;

const 一日 = 24 * 60 * 60 * 1000;

export type Invitation = {
  readonly id: string;
  readonly email: string;
  readonly expiresAt: Date;
  readonly acceptedAt: Date | null;
  readonly revokedAt: Date | null;
};

export const 招待の期限を決める = (now: Date): Date =>
  new Date(now.getTime() + 招待の有効日数 * 一日);

export const 使用済みの招待か = ({
  acceptedAt,
}: Pick<Invitation, "acceptedAt">): boolean => acceptedAt !== null;

export const 使える招待か = ({
  invitation,
  now,
}: {
  readonly invitation: Pick<
    Invitation,
    "expiresAt" | "acceptedAt" | "revokedAt"
  >;
  readonly now: Date;
}): boolean =>
  !使用済みの招待か(invitation) &&
  invitation.revokedAt === null &&
  now.getTime() < invitation.expiresAt.getTime();
