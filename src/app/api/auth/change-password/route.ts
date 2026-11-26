import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import User from '@/core/infrastructure/database/models/User';
import { getJwtSecretKey } from '@/shared/utils/auth';
import { sendPasswordChangeNotificationEmail } from '@/core/infrastructure/external/nodemailer';

export async function POST(request: NextRequest) {
  try {
    const { oldPassword, newPassword, confirmPassword } = await request.json();
    if (!oldPassword || !newPassword || !confirmPassword) {
      return NextResponse.json({ error: 'Vui lòng nhập đầy đủ thông tin' }, { status: 400 });
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: 'Mật khẩu mới và xác nhận không khớp' }, { status: 400 });
    }
    if (String(newPassword).length < 6) {
      return NextResponse.json({ error: 'Mật khẩu mới phải có ít nhất 6 ký tự' }, { status: 400 });
    }

    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Bạn chưa đăng nhập' }, { status: 401 });
    }

    let payload;
    try {
      payload = await jwtVerify(token, getJwtSecretKey());
    } catch {
      return NextResponse.json({ error: 'Token không hợp lệ hoặc đã hết hạn' }, { status: 401 });
    }

    const userId = payload.payload.userId || payload.payload.id;
    await dbConnect();
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: 'Không tìm thấy người dùng' }, { status: 404 });
    }

    const isMatch = await bcrypt.compare(String(oldPassword), user.password);
    if (!isMatch) {
      return NextResponse.json({ error: 'Mật khẩu hiện tại không đúng' }, { status: 400 });
    }

    const hashedNewPassword = await bcrypt.hash(String(newPassword), 12);
    await User.findByIdAndUpdate(user._id, { password: hashedNewPassword });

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
    return NextResponse.json({ error: 'Đổi mật khẩu thất bại' }, { status: 500 });
  }
}
