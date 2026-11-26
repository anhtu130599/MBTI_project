import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import Career from '@/models/Career';
import { verifyAdminAuth } from '@/shared/utils/auth';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json(
        { error: 'ID nghề nghiệp không hợp lệ' },
        { status: 400 }
      );
    }

    await dbConnect();
    const career = await Career.findById(params.id);

    if (!career) {
      return NextResponse.json(
        { error: 'Không tìm thấy nghề nghiệp' },
        { status: 404 }
      );
    }

    return NextResponse.json(career);
  } catch (error) {
    console.error('Error fetching career:', error);
    return NextResponse.json(
      { error: 'Không thể tải chi tiết nghề nghiệp' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json(
        { error: 'ID nghề nghiệp không hợp lệ' },
        { status: 400 }
      );
    }

    await dbConnect();
    const updates = await request.json();

    const career = await Career.findByIdAndUpdate(
      params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!career) {
      return NextResponse.json(
        { error: 'Không tìm thấy nghề nghiệp' },
        { status: 404 }
      );
    }

    return NextResponse.json(career);
  } catch (error) {
    console.error('Error updating career:', error);
    return NextResponse.json(
      { error: 'Không thể cập nhật nghề nghiệp' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json(
        { error: 'ID nghề nghiệp không hợp lệ' },
        { status: 400 }
      );
    }

    await dbConnect();
    const career = await Career.findByIdAndDelete(params.id);

    if (!career) {
      return NextResponse.json(
        { error: 'Không tìm thấy nghề nghiệp' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: 'Xóa nghề nghiệp thành công' });
  } catch (error) {
    console.error('Error deleting career:', error);
    return NextResponse.json(
      { error: 'Không thể xóa nghề nghiệp' },
      { status: 500 }
    );
  }
}
