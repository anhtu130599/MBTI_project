import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Question from '@/core/infrastructure/database/models/Question';

export async function GET() {
  try {
    await dbConnect();
    const questions = await Question.find({ isActive: { $ne: false } })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    const sanitizedQuestions = questions.map((q) => ({
      _id: q._id,
      text: q.text,
      category: q.category,
      isActive: q.isActive !== false,
      order: q.order || 0,
      options: (q.options || []).map((opt: { id?: string; _id?: unknown; text: string }) => ({
        id: opt.id || String(opt._id),
        text: opt.text,
      })),
    }));

    return NextResponse.json(sanitizedQuestions);
  } catch (error) {
    console.error('Error fetching questions:', error);
    return NextResponse.json(
      { error: 'Không thể tải danh sách câu hỏi' },
      { status: 500 }
    );
  }
}
