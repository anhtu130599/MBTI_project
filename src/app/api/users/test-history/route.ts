import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { jwtVerify } from 'jose';
import dbConnect from '@/lib/mongodb';
import { getJwtSecretKey } from '@/shared/utils/auth';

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
    const { TestResult } = await import('@/models');
    const resultId = request.nextUrl.searchParams.get('id');

    if (resultId) {
      if (!mongoose.Types.ObjectId.isValid(resultId)) {
        return NextResponse.json({ error: 'ID kết quả không hợp lệ' }, { status: 400 });
      }
      const single = await TestResult.findOne({ _id: resultId, userId }).lean<{
        _id: mongoose.Types.ObjectId;
        personalityType: string;
        scores: Record<string, number>;
        percentages: Record<string, number>;
        careerRecommendations: string[];
        totalQuestions: number;
        createdAt: Date;
      }>();
      if (!single) {
        return NextResponse.json({ error: 'Không tìm thấy kết quả trong lịch sử' }, { status: 404 });
      }
      return NextResponse.json({
        id: String(single._id),
        personalityType: single.personalityType,
        type: single.personalityType,
        scores: single.scores,
        percentages: single.percentages,
        careerRecommendations: single.careerRecommendations,
        totalQuestions: single.totalQuestions,
        createdAt: single.createdAt,
        timestamp: single.createdAt,
      });
    }

    const testHistory = await TestResult.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    const formattedHistory = testHistory.map((result) => ({
      id: String(result._id),
      personalityType: result.personalityType,
      type: result.personalityType,
      scores: result.scores,
      percentages: result.percentages,
      careerRecommendations: result.careerRecommendations,
      totalQuestions: result.totalQuestions,
      createdAt: result.createdAt,
      timestamp: result.createdAt,
    }));

    return NextResponse.json(formattedHistory);
  } catch (e) {
    const error = e as Error;
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Bạn chưa đăng nhập', message: 'Unauthorized' },
        { status: 401 }
      );
    }
    console.error('Get test history error:', error);
    return NextResponse.json(
      { error: 'Không thể tải lịch sử làm bài', message: 'Internal server error' },
      { status: 500 }
    );
  }
}
