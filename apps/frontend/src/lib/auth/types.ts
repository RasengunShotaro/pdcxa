export interface AuthUser {
  readonly id: string;
  readonly displayName: string | null;
  readonly imageUrl: string | null;
  readonly userName: string | null;
  readonly email: string | null;
}
