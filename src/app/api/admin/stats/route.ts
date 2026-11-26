import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { verifyAdminAuth } from '@/shared/utils/auth';

export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json(
        { message: authResult.error },
        { status: authResult.status }
      );
    }

    await dbConnect();

    const User = (await import('@/core/infrastructure/database/models/User')).default;
    const Question = (await import('@/core/infrastructure/database/models/Question')).default;
    const PersonalityDetailInfo = (await import('@/core/infrastructure/database/models/PersonalityDetailInfo')).default;
    const Career = (await import('@/core/infrastructure/database/models/Career')).default;
    const { TestResult } = await import('@/models');

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalUsers,
      totalQuestions,
      totalPersonalityTypes,
      totalCareers,
      recentUsers,
      totalUsersBefore30Days,
      totalTestsCompleted,
      recentTestsCount,
    ] = await Promise.all([
      User.countDocuments(),
      Question.countDocuments({ isActive: { $ne: false } }),
      PersonalityDetailInfo.countDocuments(),
      Career.countDocuments(),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      User.countDocuments({ createdAt: { $lt: thirtyDaysAgo } }),
      TestResult.countDocuments(),
      TestResult.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    ]);

    const growthPercentage =
      totalUsersBefore30Days > 0
        ? Math.round((recentUsers / totalUsersBefore30Days) * 100)
        : recentUsers > 0
          ? 100
          : 0;

    return NextResponse.json({
      totalUsers,
      totalTestsCompleted,
      totalQuestions,
      totalPersonalityTypes,
      totalCareers,
      recentTestsCount,
      growthPercentage,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('Admin stats error:', error);
    return NextResponse.json({ message }, { status: 500 });
  }
}
