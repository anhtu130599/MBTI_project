import { Inter } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import { ThemeRegistry } from '@/shared/components/ThemeRegistry';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  display: 'swap',
});

export const metadata = {
  title: 'MBTI Career Test — Khám phá Tính cách & Định hướng Nghề nghiệp',
  description: 'Khám phá tính cách của bạn và tìm kiếm nghề nghiệp phù hợp với bài kiểm tra MBTI chuẩn xác.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className={inter.className}>
        <ThemeRegistry>
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
          {children}
        </ThemeRegistry>
      </body>
    </html>
  );
}
