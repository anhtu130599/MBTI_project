import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Career from '@/models/Career';
import { verifyAdminAuth } from '@/shared/utils/auth';

export async function GET() {
  try {
    await dbConnect();
    const careers = await Career.find().sort({ title: 1 });
    return NextResponse.json(careers);
  } catch (error) {
    console.error('Error fetching careers:', error);
    return NextResponse.json(
      { error: 'Không thể tải danh sách nghề nghiệp' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    await dbConnect();
    const careerData = await request.json();

    const career = await Career.create(careerData);
    return NextResponse.json(career, { status: 201 });
  } catch (error) {
    console.error('Error creating career:', error);
    return NextResponse.json(
      { error: 'Không thể tạo nghề nghiệp' },
      { status: 500 }
    );
  }
}
