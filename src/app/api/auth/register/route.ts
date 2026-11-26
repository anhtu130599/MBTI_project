import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import { signAuthToken } from '@/shared/utils/auth';
import { sendVerificationEmail } from '@/core/infrastructure/external/nodemailer';

export async function POST(request: NextRequest) {
  try {
    const { username, firstName, lastName, email, password } = await request.json();

    if (!username || !firstName || !lastName || !email || !password) {
      return NextResponse.json(
        { error: 'Vui lòng điền đầy đủ tất cả thông tin', message: 'Vui lòng điền đầy đủ tất cả thông tin' },
        { status: 400 }
      );
    }

    const trimmedUsername = String(username).trim();
    const trimmedEmail = String(email).trim().toLowerCase();

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(trimmedUsername)) {
      return NextResponse.json(
        {
          error: 'Tên đăng nhập chỉ được chứa chữ cái, số, dấu gạch dưới (3–30 ký tự)',
          message: 'Tên đăng nhập chỉ được chứa chữ cái, số, dấu gạch dưới (3–30 ký tự)',
        },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: 'Mật khẩu phải có ít nhất 6 ký tự', message: 'Mật khẩu phải có ít nhất 6 ký tự' },
        { status: 400 }
      );
    }

    await dbConnect();
    const User = (await import('@/core/infrastructure/database/models/User')).default;

    const existingUsername = await User.findOne({ username: trimmedUsername });
    if (existingUsername) {
      return NextResponse.json(
        { error: 'Tên đăng nhập đã tồn tại', message: 'Tên đăng nhập đã tồn tại' },
        { status: 400 }
      );
    }

    const existingEmail = await User.findOne({ email: trimmedEmail });
    if (existingEmail) {
      return NextResponse.json(
        { error: 'Email đã được sử dụng', message: 'Email đã được sử dụng' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(String(password), 12);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const newUser = new User({
      username: trimmedUsername,
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      email: trimmedEmail,
      password: hashedPassword,
      role: 'user',
      isVerified: false,
      emailVerified: false,
      verificationToken,
      verificationTokenExpires,
    });

    await newUser.save();

    let emailSent = false;
    try {
      emailSent = await sendVerificationEmail(
        trimmedEmail,
        verificationToken,
        `${newUser.firstName} ${newUser.lastName}`,
        newUser.username
      );
    } catch (emailErr) {
      console.warn('Verification email send failed after user creation:', emailErr);
      emailSent = false;
    }

    const token = await signAuthToken({
      userId: newUser._id.toString(),
      username: newUser.username,
      role: newUser.role,
    });

    const response = NextResponse.json(
      {
        success: true,
        emailSent,
        message: emailSent
          ? 'Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.'
          : 'Đăng ký thành công! (Chưa thể gửi email xác thực lúc này.)',
        user: {
          _id: newUser._id,
          id: newUser._id,
          username: newUser.username,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          email: newUser.email,
          role: newUser.role,
          emailVerified: false,
        },
      },
      { status: 201 }
    );

    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Đăng ký thất bại, vui lòng thử lại', message: 'Đăng ký thất bại, vui lòng thử lại' },
      { status: 500 }
    );
  }
}
