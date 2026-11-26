import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { jwtVerify } from 'jose';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import dbConnect from '@/lib/mongodb';
import { getJwtSecretKey } from '@/shared/utils/auth';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

async function getAuthenticatedUser(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) {
    throw new Error('Unauthorized');
  }

  try {
    const payload = await jwtVerify(token, getJwtSecretKey());
    const userId = payload.payload.userId || payload.payload.id;
    if (!userId) throw new Error('Unauthorized');
    return String(userId);
  } catch {
    throw new Error('Unauthorized');
  }
}

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser(request);

    await dbConnect();
    const User = (await import('@/core/infrastructure/database/models/User')).default;

    const user = await User.findById(userId).select(
      '-password -verificationToken -verificationTokenExpires -resetPasswordToken -resetPasswordExpires'
    );

    if (!user) {
      return NextResponse.json(
        { error: 'Không tìm thấy người dùng', message: 'Không tìm thấy người dùng' },
        { status: 404 }
      );
    }

    return NextResponse.json({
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
    });
  } catch (e) {
    const error = e as Error;
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Bạn chưa đăng nhập', message: 'Bạn chưa đăng nhập' },
        { status: 401 }
      );
    }
    console.error('Get profile error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống', message: 'Lỗi hệ thống' },
      { status: 500 }
    );
  }
}

interface UpdateData {
  firstName?: string;
  lastName?: string;
  avatar?: string;
  profilePicture?: string;
}

export async function PUT(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser(request);

    await dbConnect();
    const User = (await import('@/core/infrastructure/database/models/User')).default;

    const updateData: UpdateData = {};
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const jsonData = await request.json();
      if (typeof jsonData.firstName === 'string') updateData.firstName = jsonData.firstName.trim();
      if (typeof jsonData.lastName === 'string') updateData.lastName = jsonData.lastName.trim();
    } else if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const firstName = formData.get('firstName');
      const lastName = formData.get('lastName');
      const avatarFile = formData.get('avatar') as File | null;

      if (typeof firstName === 'string' && firstName.trim()) {
        updateData.firstName = firstName.trim();
      }
      if (typeof lastName === 'string' && lastName.trim()) {
        updateData.lastName = lastName.trim();
      }

      if (avatarFile && avatarFile.size > 0) {
        if (avatarFile.size > MAX_AVATAR_BYTES) {
          return NextResponse.json(
            { error: 'Ảnh đại diện không được vượt quá 2MB', message: 'Ảnh đại diện không được vượt quá 2MB' },
            { status: 400 }
          );
        }

        if (!ALLOWED_IMAGE_MIMES.has(avatarFile.type)) {
          return NextResponse.json(
            {
              error: 'Định dạng ảnh không hợp lệ (chỉ chấp nhận JPG, PNG, WEBP)',
              message: 'Định dạng ảnh không hợp lệ (chỉ chấp nhận JPG, PNG, WEBP)',
            },
            { status: 400 }
          );
        }

        const bytes = await avatarFile.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const ext = detectImageExtension(buffer);

        if (!ext) {
          return NextResponse.json(
            {
              error: 'Tệp tải lên không phải ảnh JPG, PNG hoặc WEBP hợp lệ',
              message: 'Tệp tải lên không phải ảnh JPG, PNG hoặc WEBP hợp lệ',
            },
            { status: 400 }
          );
        }

        const safeFileName = `${userId}-${crypto.randomUUID()}.${ext}`;
        const avatarsDir = join(process.cwd(), 'public', 'avatars');
        await mkdir(avatarsDir, { recursive: true });
        await writeFile(join(avatarsDir, safeFileName), buffer);

        const avatarUrl = `/avatars/${safeFileName}`;
        updateData.avatar = avatarUrl;
        updateData.profilePicture = avatarUrl;
      }
    } else {
      return NextResponse.json(
        {
          error: 'Content-Type phải là application/json hoặc multipart/form-data',
          message: 'Content-Type phải là application/json hoặc multipart/form-data',
        },
        { status: 400 }
      );
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true }
    ).select('-password -verificationToken -verificationTokenExpires -resetPasswordToken -resetPasswordExpires');

    if (!user) {
      return NextResponse.json(
        { error: 'Không tìm thấy người dùng', message: 'Không tìm thấy người dùng' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Cập nhật hồ sơ thành công!',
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
  } catch (e) {
    const error = e as Error;
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Bạn chưa đăng nhập', message: 'Bạn chưa đăng nhập' },
        { status: 401 }
      );
    }
    console.error('Update profile error:', error);
    return NextResponse.json(
      { error: 'Lỗi cập nhật hồ sơ', message: 'Lỗi cập nhật hồ sơ' },
      { status: 500 }
    );
  }
}
