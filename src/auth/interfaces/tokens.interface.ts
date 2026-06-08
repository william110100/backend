import type { UserDocument } from '../../users/schemas/user.schema';

export interface AuthResult {
  user: UserDocument;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshClaims {
  sub: string;
  jti: string;
}
