import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import dbConnect from '@/lib/mongodb';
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
    const data = await request.json();

    if (!data.answers || typeof data.answers !== 'object' || Array.isArray(data.answers)) {
      return NextResponse.json(
        { error: 'Thiếu hoặc sai định dạng câu trả lời.' },
        { status: 400 }
      );
    }

    await dbConnect();
    const activeQuestions = (await QuestionModel.find({
      isActive: { $ne: false },
    }).lean()) as unknown as ScorableQuestion[];

    const mbtiResult = calculateMBTIFromQuestions(data.answers, activeQuestions);

    if (mbtiResult.matchedAnswers === 0) {
      return NextResponse.json(
        { error: 'Không có câu trả lời hợp lệ nào khớp với bộ câu hỏi hiện tại.' },
        { status: 400 }
      );
    }

    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;
    let userId: unknown = null;

    if (token) {
      try {
        const payload = await jwtVerify(token, getJwtSecretKey());
        userId = payload.payload.id || payload.payload.userId || null;
      } catch {
        userId = null;
      }
    }

    const careerRecommendations = await getCareerRecommendations(mbtiResult.type);

    return NextResponse.json({
      success: true,
      personalityType: mbtiResult.type,
      type: mbtiResult.type,
      careerRecommendations,
      scores: mbtiResult.scores,
      percentages: mbtiResult.percentages,
      total_questions: mbtiResult.total_questions,
      timestamp: new Date(),
      isLoggedIn: Boolean(userId),
    });
  } catch (error) {
    console.error('Error processing test submission:', error);
    return NextResponse.json(
      { error: 'Không thể xử lý kết quả bài kiểm tra' },
      { status: 500 }
    );
  }
}
