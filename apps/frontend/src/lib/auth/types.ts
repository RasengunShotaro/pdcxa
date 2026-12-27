export interface AuthUser {
  readonly id: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly fullName: string | null;
  readonly imageUrl: string;
  readonly userName: string | null;
  readonly email: string | null;
}
