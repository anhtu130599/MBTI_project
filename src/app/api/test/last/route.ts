import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import dbConnect from '@/lib/mongodb';
import { TestResult } from '@/models';
import { getJwtSecretKey } from '@/shared/utils/auth';

export async function GET() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 });
    }
    let payload;
    try {
      payload = await jwtVerify(token, getJwtSecretKey());
    } catch {
      return NextResponse.json({ error: 'Token không hợp lệ.' }, { status: 401 });
    }
    const userId = payload.payload.userId || payload.payload.id;
    await dbConnect();
    const result = await TestResult.findOne({ userId }).sort({ createdAt: -1 });
    if (!result) {
      return NextResponse.json({ error: 'Chưa có kết quả.' }, { status: 404 });
    }
    return NextResponse.json({
      id: result._id,
      personalityType: result.personalityType,
      careerRecommendations: result.careerRecommendations,
      timestamp: result.createdAt,
    });
  } catch (error) {
    console.error('Error fetching last test result:', error);
    return NextResponse.json({ error: 'Không thể tải kết quả gần nhất' }, { status: 500 });
  }
}
