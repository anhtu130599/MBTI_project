import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

function getEdgeJwtSecret(): Uint8Array | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      return null;
    }
    return new TextEncoder().encode('dev-fallback-secret');
  }
  return new TextEncoder().encode(secret);
}

function redirectToLogin(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('redirect', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('auth-token')?.value;

  if (!token) {
    return redirectToLogin(request);
  }

  const secretKey = getEdgeJwtSecret();
  if (!secretKey) {
    return redirectToLogin(request);
  }

  try {
    const { payload } = await jwtVerify(token, secretKey);
    const userId = payload.userId || payload.id;
    if (!userId) {
      return redirectToLogin(request);
    }

    if (pathname.startsWith('/admin') && payload.role !== 'admin') {
      return NextResponse.redirect(new URL('/', request.url));
    }

    return NextResponse.next();
  } catch {
    return redirectToLogin(request);
  }
}

export const config = {
  matcher: ['/admin/:path*', '/profile/:path*', '/settings/:path*', '/change-password'],
};
