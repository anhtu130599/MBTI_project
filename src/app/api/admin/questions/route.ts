import { NextResponse, NextRequest } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Question from '@/core/infrastructure/database/models/Question';
import { verifyAdminAuth } from '@/shared/utils/auth';

interface OptionInput {
  text: string;
  value: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    await dbConnect();
    const questions = await Question.find().sort({ createdAt: -1 });
    return NextResponse.json(questions);
  } catch (error) {
    console.error('Error fetching questions:', error);
    return NextResponse.json({ error: 'Lỗi khi tải câu hỏi' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    await dbConnect();
    const data = await request.json();

    if (!Array.isArray(data.options) || data.options.length < 2) {
      return NextResponse.json({ error: 'Vui lòng nhập đầy đủ thông tin' }, { status: 400 });
    }

    const transformedData = {
      ...data,
      text: String(data.text || '').trim(),
      options: data.options.map((option: OptionInput, index: number) => ({
        id: `option_${index + 1}`,
        text: String(option.text || '').trim(),
        value: option.value,
      })),
    };

    if (!transformedData.text || !transformedData.category) {
      return NextResponse.json({ error: 'Vui lòng nhập đầy đủ thông tin' }, { status: 400 });
    }

    for (const option of transformedData.options) {
      if (!option.text || !option.value) {
        return NextResponse.json(
          { error: 'Vui lòng nhập đầy đủ nội dung và giá trị cho tất cả đáp án' },
          { status: 400 }
        );
      }
    }

    const existingQuestion = await Question.findOne({
      text: { $regex: new RegExp(`^${escapeRegex(transformedData.text)}$`, 'i') },
    });

    if (existingQuestion) {
      return NextResponse.json(
        {
          error: 'Câu hỏi này đã tồn tại trong hệ thống. Vui lòng kiểm tra lại hoặc sử dụng câu hỏi khác.',
        },
        { status: 409 }
      );
    }

    const question = await Question.create(transformedData);
    return NextResponse.json(question);
  } catch (error) {
    console.error('Error creating question:', error);
    return NextResponse.json({ error: 'Lỗi khi tạo câu hỏi' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    await dbConnect();
    const data = await request.json();
    const { _id, ...updateData } = data;

    if (!_id) {
      return NextResponse.json({ error: 'Thiếu ID câu hỏi' }, { status: 400 });
    }

    const trimmedText = String(updateData.text || '').trim();
    if (!trimmedText || !Array.isArray(updateData.options) || updateData.options.length < 2) {
      return NextResponse.json({ error: 'Vui lòng nhập đầy đủ thông tin' }, { status: 400 });
    }

    const existingDuplicate = await Question.findOne({
      _id: { $ne: _id },
      text: { $regex: new RegExp(`^${escapeRegex(trimmedText)}$`, 'i') },
    });

    if (existingDuplicate) {
      return NextResponse.json(
        { error: 'Câu hỏi này đã tồn tại trong hệ thống.' },
        { status: 409 }
      );
    }

    const transformedData = {
      ...updateData,
      text: trimmedText,
      options: updateData.options.map((option: OptionInput, index: number) => ({
        id: `option_${index + 1}`,
        text: String(option.text || '').trim(),
        value: option.value,
      })),
    };

    const question = await Question.findByIdAndUpdate(_id, transformedData, { new: true });

    if (!question) {
      return NextResponse.json({ error: 'Không tìm thấy câu hỏi' }, { status: 404 });
    }

    return NextResponse.json(question);
  } catch (error) {
    console.error('Error updating question:', error);
    return NextResponse.json({ error: 'Lỗi khi cập nhật câu hỏi' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authResult = await verifyAdminAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    await dbConnect();
    const { _id } = await request.json();

    if (!_id) {
      return NextResponse.json({ error: 'Thiếu ID câu hỏi' }, { status: 400 });
    }

    const question = await Question.findByIdAndDelete(_id);

    if (!question) {
      return NextResponse.json({ error: 'Không tìm thấy câu hỏi' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting question:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa câu hỏi' }, { status: 500 });
  }
}
