import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import User from '@/core/infrastructure/database/models/User';
import { verifyAdminAuth } from '@/shared/utils/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'ID người dùng không hợp lệ' }, { status: 400 });
    }

    await dbConnect();
    const user = await User.findById(params.id).select(
      '-password -verificationToken -verificationTokenExpires -resetPasswordToken -resetPasswordExpires'
    );

    if (!user) {
      return NextResponse.json({ error: 'Không tìm thấy người dùng' }, { status: 404 });
    }

    return NextResponse.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      emailVerified: Boolean(user.emailVerified ?? user.isVerified),
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
    });
  } catch (error) {
    console.error('Error fetching user details:', error);
    return NextResponse.json({ error: 'Lỗi khi lấy thông tin người dùng' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'ID người dùng không hợp lệ' }, { status: 400 });
    }

    await dbConnect();
    const user = await User.findById(params.id);
    if (!user) {
      return NextResponse.json({ error: 'Không tìm thấy người dùng' }, { status: 404 });
    }
    if (user.role === 'admin') {
      return NextResponse.json({ error: 'Không thể xóa tài khoản admin' }, { status: 403 });
    }

    await User.findByIdAndDelete(params.id);
    return NextResponse.json({ message: 'Xóa người dùng thành công' });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa người dùng' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'ID người dùng không hợp lệ' }, { status: 400 });
    }

    const { username, email, role, emailVerified } = await request.json();
    await dbConnect();
    const user = await User.findById(params.id);
    if (!user) {
      return NextResponse.json({ error: 'Không tìm thấy người dùng' }, { status: 404 });
    }

    if (username) user.username = String(username).trim();
    if (email) user.email = String(email).trim().toLowerCase();
    if (role === 'user' || role === 'admin') user.role = role;
    if (typeof emailVerified === 'boolean') {
      user.emailVerified = emailVerified;
      user.isVerified = emailVerified;
    }

    await user.save();

    return NextResponse.json({
      message: 'Cập nhật người dùng thành công',
      user: {
        _id: user._id,
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        emailVerified: Boolean(user.emailVerified ?? user.isVerified),
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Lỗi khi cập nhật người dùng' }, { status: 500 });
  }
}
