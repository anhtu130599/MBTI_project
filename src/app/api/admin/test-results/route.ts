import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { TestResult } from '@/models';
import { verifyAdminAuth } from '@/shared/utils/auth';

export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    await dbConnect();
    const results = await TestResult.find({}).sort({ createdAt: -1 });
    return NextResponse.json({
      results: results.map((r) => ({
        id: r._id,
        userId: r.userId,
        personalityType: r.personalityType,
        careerRecommendations: r.careerRecommendations,
        timestamp: r.createdAt,
      })),
    });
  } catch (error) {
    console.error('Error fetching all test results:', error);
    return NextResponse.json({ error: 'Không thể tải danh sách kết quả test' }, { status: 500 });
  }
}
