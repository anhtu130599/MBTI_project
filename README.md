# MBTI Career Test

> **Đồ án tốt nghiệp chuyên ngành Công nghệ Thông tin năm 2025 (Web Graduation Project 2025)** — Nền tảng trắc nghiệm tính cách MBTI và tư vấn định hướng nghề nghiệp được xây dựng với Next.js 14, TypeScript, Material-UI và MongoDB.
>
> **Cập nhật & Cải thiện (26/11/2026):** Toàn bộ hệ thống đã được rà soát, vá lỗi bảo mật, chuẩn hóa dữ liệu và nâng cấp giao diện/trải nghiệm người dùng toàn diện.

## Tổng quan & Các cải thiện (26/11/2026)

- **Bảo mật & Phân quyền:** Bổ sung `src/middleware.ts` bảo vệ các route `/admin`, `/profile`, `/settings`; đồng bộ JWT `jose` (HTTP-only cookie); siết quyền admin trên các API quản trị & nghề nghiệp; xác thực upload avatar (`<= 2MB`, kiểm tra MIME + magic bytes ảnh JPG/PNG/WEBP); dùng token một lần cho xác thực email và đặt lại mật khẩu.
- **Cơ sở dữ liệu & Logic nghiệp vụ:** Đồng bộ Mongoose `UserSchema`, loại bỏ dữ liệu nhóm tính cách trùng lặp (chuẩn hóa đủ 16 loại MBTI duy nhất), lọc câu hỏi đang hoạt động (`isActive`), tính điểm và tỷ lệ phần trăm MBTI nhất quán `100%`, hỗ trợ xem chi tiết từng lần làm bài từ lịch sử, và nối dữ liệu thống kê thật lên Admin Dashboard.
- **Giao diện UI/UX & Next.js 14:** Nạp font `Inter` hỗ trợ đầy đủ tiếng Việt (`latin`, `vietnamese`), bọc `<Suspense>` cho các trang dùng `useSearchParams()`, bổ sung trang `/register` & `/forgot-password`, Header có menu Drawer cho thiết bị di động, Footer cố định đáy trang, hỗ trợ in kết quả (`@media print`), và thay thế hộp thoại mặc định bằng thông báo `react-hot-toast` / MUI `Dialog`.

## Features

- 🧠 **MBTI Personality Test** — Bài kiểm tra đánh giá 16 loại tính cách MBTI
- 💼 **Career Guidance** — Gợi ý nghề nghiệp phù hợp kèm thông tin chi tiết
- 👤 **User Profiles** — Quản lý hồ sơ cá nhân, ảnh đại diện và lịch sử làm bài
- 🔐 **Authentication** — Đăng ký, xác thực email, đăng nhập, quên/đặt lại/đổi mật khẩu
- 📊 **Admin Dashboard** — Quản lý người dùng, câu hỏi, nghề nghiệp, loại tính cách và thống kê thực tế
- 🎨 **Responsive UI** — Giao diện Material-UI v5 tối ưu cho Desktop, Tablet và Mobile

## Architecture

Dự án áp dụng Clean Architecture kết hợp tổ chức theo Feature Modules trong Next.js 14 App Router:

```
src/
├── middleware.ts  # Edge route protection (jose JWT & role check)
├── app/           # Next.js App Router (Main UI, Admin UI & API Route Handlers)
├── core/          # Clean Architecture core
│   ├── domain/    # Entities & shared contracts
│   ├── application/ # Repository interfaces
│   └── infrastructure/ # MongoDB/Mongoose models, JWT, Nodemailer, Cache
├── features/      # Feature-based modules (auth, test, user, admin)
├── models/        # Mongoose model exports & TestResult
└── shared/        # Shared UI components, theme, constants, validation & helpers
```

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Material-UI (MUI v5)
- **Database**: MongoDB with Mongoose
- **Cache**: Redis (tùy chọn)
- **Authentication**: JWT (`jose`) với HTTP-only cookie
- **Email**: Nodemailer (SMTP)

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB
- Redis (optional, for caching)

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd MBTI_project
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env.local
# Edit .env.local with your configuration
```

4. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/mbti_db
JWT_SECRET=your-secret-key
PASSWORD_RESET_SECRET=your-reset-secret
NEXT_PUBLIC_APP_URL=http://localhost:3000
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
REDIS_URL=redis://localhost:6379
```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.
