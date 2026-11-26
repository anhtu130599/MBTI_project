import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import bcryptjs from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import User from '@/core/infrastructure/database/models/User';
import { getJwtSecretKey } from '@/shared/utils/auth';
import { sendPasswordChangeNotificationEmail } from '@/core/infrastructure/external/nodemailer';

export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Bạn chưa đăng nhập', message: 'Bạn chưa đăng nhập' }, { status: 401 });
    }

    let payload;
    try {
      payload = await jwtVerify(token, getJwtSecretKey());
    } catch {
      return NextResponse.json(
        { error: 'Phiên đăng nhập không hợp lệ', message: 'Phiên đăng nhập không hợp lệ' },
        { status: 401 }
      );
    }

    const userId = payload.payload.userId || payload.payload.id;
    const { currentPassword, newPassword } = await request.json();

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới', message: 'Vui lòng nhập đầy đủ thông tin' },
        { status: 400 }
      );
    }

    if (String(newPassword).length < 6) {
      return NextResponse.json(
        { error: 'Mật khẩu mới phải có ít nhất 6 ký tự', message: 'Mật khẩu mới phải có ít nhất 6 ký tự' },
        { status: 400 }
      );
    }

    await dbConnect();
    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.json({ error: 'Không tìm thấy người dùng', message: 'Không tìm thấy người dùng' }, { status: 404 });
    }

    const isValidPassword = await bcryptjs.compare(String(currentPassword), user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Mật khẩu hiện tại không đúng', message: 'Mật khẩu hiện tại không đúng' },
        { status: 400 }
      );
    }

    const hashedNewPassword = await bcryptjs.hash(String(newPassword), 12);
    await User.findByIdAndUpdate(userId, { password: hashedNewPassword });

    let emailSent = false;
    try {
      emailSent = await sendPasswordChangeNotificationEmail(user.email, user.username);
    } catch (emailError) {
      console.error('Error sending password change notification:', emailError);
      emailSent = false;
    }

    return NextResponse.json({
      success: true,
      message: 'Đổi mật khẩu thành công',
      emailNotificationSent: emailSent,
    });
  } catch (error) {
    console.error('Error changing password:', error);
    return NextResponse.json(
      { error: 'Đổi mật khẩu thất bại', message: 'Đổi mật khẩu thất bại' },
      { status: 500 }
    );
  }
}
