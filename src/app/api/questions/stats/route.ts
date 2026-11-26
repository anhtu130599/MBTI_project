import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Question from '@/core/infrastructure/database/models/Question';

export async function GET() {
  try {
    await dbConnect();

    const activeFilter = { isActive: { $ne: false } };
    const [totalQuestions, categoryStats] = await Promise.all([
      Question.countDocuments(activeFilter),
      Question.aggregate([
        { $match: activeFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const categories: Record<string, number> = categoryStats.reduce(
      (acc: Record<string, number>, cat: { _id: string; count: number }) => {
        if (cat._id) {
          acc[cat._id] = cat.count;
        }
        return acc;
      },
      {}
    );

    return NextResponse.json({
      success: true,
      data: {
        totalQuestions,
        categories: {
          EI: categories.EI || 0,
          SN: categories.SN || 0,
          TF: categories.TF || 0,
          JP: categories.JP || 0,
        },
        // Ước tính ~15 giây/câu (20 câu ~ 5 phút) khớp với mô tả sản phẩm
        estimatedTime: totalQuestions > 0 ? Math.max(1, Math.ceil(totalQuestions * 0.25)) : 0,
      },
    });
  } catch (error) {
    console.error('Error fetching question stats:', error);
    return NextResponse.json(
      { success: false, error: 'Không thể tải thống kê câu hỏi' },
      { status: 500 }
    );
  }
}
