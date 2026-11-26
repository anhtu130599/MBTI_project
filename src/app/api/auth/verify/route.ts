import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import dbConnect from '@/lib/mongodb';
import User from '@/core/infrastructure/database/models/User';

interface VerifyPayload extends jwt.JwtPayload {
  email: string;
}

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();

    if (!token || typeof token !== 'string') {
      return NextResponse.json(
        { error: 'Token xác thực không hợp lệ' },
        { status: 400 }
      );
    }

    await dbConnect();

    let user = await User.findOne({ verificationToken: token });

    // Backward-compatible fallback for legacy JWT verification tokens
    if (!user && process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET) as VerifyPayload;
        if (decoded?.email) {
          user = await User.findOne({ email: decoded.email.toLowerCase() });
        }
      } catch {
        // Ignore JWT parse failure for opaque hex tokens
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Token xác thực không hợp lệ hoặc đã được sử dụng' },
        { status: 400 }
      );
    }

    if (user.emailVerified || user.isVerified) {
      return NextResponse.json({
        success: true,
        message: 'Email đã được xác thực trước đó',
      });
    }

    if (user.verificationToken && user.verificationToken !== token) {
      return NextResponse.json(
        { error: 'Token xác thực không đúng' },
        { status: 400 }
      );
    }

    if (user.verificationTokenExpires && user.verificationTokenExpires < new Date()) {
      return NextResponse.json(
        { error: 'Token xác thực đã hết hạn' },
        { status: 400 }
      );
    }

    user.emailVerified = true;
    user.isVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpires = null;
    await user.save();

    return NextResponse.json({
      success: true,
      message: 'Xác thực email thành công!',
    });
  } catch (e) {
    console.error('Error verifying email:', e);
    return NextResponse.json(
      { error: 'Xác thực email thất bại' },
      { status: 500 }
    );
  }
}
