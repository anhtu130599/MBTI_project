import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import dbConnect from '@/lib/mongodb';
import { getJwtSecretKey } from '@/shared/utils/auth';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    let payload;
    try {
      payload = await jwtVerify(token, getJwtSecretKey());
    } catch {
      return NextResponse.json({ error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }

    const userId = payload.payload.userId || payload.payload.id;
    if (!userId) {
      return NextResponse.json({ error: 'Token không hợp lệ' }, { status: 401 });
    }

    await dbConnect();
    const User = (await import('@/core/infrastructure/database/models/User')).default;
    const user = await User.findById(userId).select(
      '-password -verificationToken -verificationTokenExpires -resetPasswordToken -resetPasswordExpires'
    );

    if (!user) {
      return NextResponse.json({ error: 'Không tìm thấy người dùng' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        _id: user._id,
        username: user.username,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email,
        role: user.role,
        emailVerified: Boolean(user.emailVerified ?? user.isVerified),
        avatar: user.avatar || user.profilePicture || '',
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Lỗi máy chủ';
    console.error('Get user error:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
