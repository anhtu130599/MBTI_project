import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import dbConnect from '@/lib/mongodb';
import { TestResult } from '@/models';
import QuestionModel from '@/models/Question';
import { getJwtSecretKey } from '@/shared/utils/auth';
import { calculateMBTIFromQuestions, ScorableQuestion } from '@/shared/utils/mbtiCalculator';

async function getCareerRecommendations(personalityType: string): Promise<string[]> {
  try {
    const Career = (await import('@/models/Career')).default;
    const careers = await Career.find({
      personalityTypes: { $in: [personalityType] },
    })
      .select('title')
      .sort({ title: 1 })
      .limit(10);

    return careers.map((career) => career.title);
  } catch (error) {
    console.error('Error fetching career recommendations from database:', error);
    return [];
  }
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json(
        { error: 'Bạn cần đăng nhập để lưu kết quả test.', requireLogin: true },
        { status: 401 }
      );
    }

    let userId;
    try {
      const payload = await jwtVerify(token, getJwtSecretKey());
      userId = payload.payload.id || payload.payload.userId;
      if (!userId) throw new Error('Invalid user');
    } catch {
      return NextResponse.json(
        { error: 'Token không hợp lệ. Vui lòng đăng nhập lại.', requireLogin: true },
        { status: 401 }
      );
    }

    const data = await request.json();
    const { testResult, answers } = data || {};

    await dbConnect();

    let finalType = testResult?.type;
    let finalScores = testResult?.scores;
    let finalPercentages = testResult?.percentages;
    let finalTotalQuestions = testResult?.total_questions || 0;

    // Recompute server-side from answers when available to prevent client tampering
    if (answers && typeof answers === 'object' && !Array.isArray(answers) && Object.keys(answers).length > 0) {
      const activeQuestions = (await QuestionModel.find({
        isActive: { $ne: false },
      }).lean()) as unknown as ScorableQuestion[];

      const computed = calculateMBTIFromQuestions(answers, activeQuestions);
      if (computed.matchedAnswers > 0) {
        finalType = computed.type;
        finalScores = computed.scores;
        finalPercentages = computed.percentages;
        finalTotalQuestions = computed.total_questions;
      }
    }

    if (
      !finalType ||
      !/^[A-Z]{4}$/.test(String(finalType)) ||
      !finalScores ||
      !finalPercentages ||
      finalTotalQuestions < 1
    ) {
      return NextResponse.json(
        { error: 'Dữ liệu kết quả bài test không hợp lệ.' },
        { status: 400 }
      );
    }

    const careerRecommendations = await getCareerRecommendations(finalType);

    const savedResult = await TestResult.create({
      userId,
      personalityType: finalType,
      scores: finalScores,
      percentages: finalPercentages,
      careerRecommendations,
      answers: answers || {},
      totalQuestions: finalTotalQuestions,
    });

    return NextResponse.json({
      success: true,
      message: 'Kết quả đã được lưu vào lịch sử tài khoản thành công!',
      id: savedResult._id,
      timestamp: savedResult.createdAt,
    });
  } catch (error) {
    console.error('Error saving test result:', error);
    return NextResponse.json(
      { error: 'Có lỗi xảy ra khi lưu kết quả. Vui lòng thử lại.' },
      { status: 500 }
    );
  }
}
