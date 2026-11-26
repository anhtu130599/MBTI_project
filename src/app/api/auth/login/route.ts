import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import { signAuthToken } from '@/shared/utils/auth';

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        {
          error: 'Vui lòng nhập tên đăng nhập và mật khẩu',
          message: 'Vui lòng nhập tên đăng nhập và mật khẩu',
        },
        { status: 400 }
      );
    }

    await dbConnect();
    const User = (await import('@/core/infrastructure/database/models/User')).default;
    const user = await User.findOne({ username: String(username).trim() });

    if (!user) {
      return NextResponse.json(
        {
          error: 'Tên đăng nhập hoặc mật khẩu không đúng',
          message: 'Tên đăng nhập hoặc mật khẩu không đúng',
        },
        { status: 401 }
      );
    }

    const isValidPassword = await bcrypt.compare(String(password), user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        {
          error: 'Tên đăng nhập hoặc mật khẩu không đúng',
          message: 'Tên đăng nhập hoặc mật khẩu không đúng',
        },
        { status: 401 }
      );
    }

    try {
      await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });
    } catch (updateError) {
      console.warn('Could not update lastLogin:', updateError);
    }

    const token = await signAuthToken({
      userId: user._id.toString(),
      username: user.username,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        _id: user._id,
        username: user.username,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email,
        role: user.role,
        emailVerified: Boolean(user.emailVerified ?? user.isVerified),
        avatar: user.avatar || user.profilePicture || '',
      },
    });

    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Lỗi hệ thống khi đăng nhập';
    console.error('Login error:', error);
    return NextResponse.json(
      { error: message, message },
      { status: 500 }
    );
  }
}
