import { NextRequest } from 'next/server';
import { jwtVerify, SignJWT } from 'jose';

export interface UserJWTPayload {
  userId: string;
  username: string;
  role: string;
}

/**
 * Returns the JWT signing/verification key as a UTF-8 byte array.
 * Fails fast in production if JWT_SECRET is not configured.
 */
export function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET environment variable is required in production');
    }
    return new TextEncoder().encode('dev-fallback-secret');
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs an authentication JWT using jose HS256 with a 7-day expiration.
 */
export async function signAuthToken(payload: UserJWTPayload): Promise<string> {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 60 * 60 * 24 * 7;

  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .sign(getJwtSecretKey());
}

export const getAuthHeaders = async () => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
  }
  return {};
};

// Helper function to verify admin authentication
export async function verifyAdminAuth(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;

  if (!token) {
    return { success: false as const, error: 'Bạn chưa đăng nhập', status: 401 };
  }

  try {
    const payload = await jwtVerify(token, getJwtSecretKey());
    const userData = payload.payload as unknown as UserJWTPayload & { id?: string };
    const userId = userData.userId || userData.id;

    if (!userId) {
      return { success: false as const, error: 'Token không hợp lệ', status: 401 };
    }

    if (userData.role !== 'admin') {
      return { success: false as const, error: 'Bạn không có quyền quản trị viên', status: 403 };
    }

    return {
      success: true as const,
      userId,
      username: userData.username,
      role: userData.role,
    };
  } catch {
    return { success: false as const, error: 'Token không hợp lệ hoặc đã hết hạn', status: 401 };
  }
}

// Helper function to verify user authentication (non-admin)
export async function verifyUserAuth(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;

  if (!token) {
    return { success: false as const, error: 'Bạn chưa đăng nhập', status: 401 };
  }

  try {
    const payload = await jwtVerify(token, getJwtSecretKey());
    const userData = payload.payload as unknown as UserJWTPayload & { id?: string };
    const userId = userData.userId || userData.id;

    if (!userId) {
      return { success: false as const, error: 'Token không hợp lệ', status: 401 };
    }

    return {
      success: true as const,
      userId,
      username: userData.username,
      role: userData.role,
    };
  } catch {
    return { success: false as const, error: 'Token không hợp lệ hoặc đã hết hạn', status: 401 };
  }
}
