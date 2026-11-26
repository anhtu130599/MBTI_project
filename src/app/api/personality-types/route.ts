import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import PersonalityDetailInfo from '@/core/infrastructure/database/models/PersonalityDetailInfo';
import Career from '@/models/Career';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const types = await PersonalityDetailInfo.find().sort({ type: 1 }).lean();

    // Deduplicate by MBTI code in memory as an additional safeguard
    const seen = new Set<string>();
    const uniqueTypes = types.filter((t) => {
      const key = String(t.type || '').toUpperCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const includeCareers = request.nextUrl.searchParams.get('includeCareers') === '1';
    if (!includeCareers) {
      return NextResponse.json(uniqueTypes);
    }

    const careers = await Career.find()
      .select('_id title personalityTypes')
      .sort({ title: 1 })
      .lean();

    const careersByType: Record<string, Array<{ id: string; title: string }>> = {};
    for (const career of careers) {
      const item = { id: String(career._id), title: career.title };
      for (const pType of career.personalityTypes || []) {
        const key = String(pType).toUpperCase();
        if (!careersByType[key]) careersByType[key] = [];
        careersByType[key].push(item);
      }
    }

    const enrichedTypes = uniqueTypes.map((t) => ({
      ...t,
      careers: careersByType[String(t.type).toUpperCase()] || [],
    }));

    return NextResponse.json(enrichedTypes);
  } catch (error) {
    console.error('Error in GET /api/personality-types:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
