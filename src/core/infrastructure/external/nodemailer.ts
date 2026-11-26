import nodemailer from 'nodemailer';

function getAppBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASSWORD;
  return { host, port, user, pass };
}

function createTransporter() {
  const { host, port, user, pass } = getSmtpConfig();
  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Sends an email verification link to newly registered users.
 */
export async function sendVerificationEmail(
  email: string,
  token: string,
  fullName?: string,
  username?: string
): Promise<boolean> {
  const transporter = createTransporter();
  const { user } = getSmtpConfig();
  if (!transporter || !user) {
    console.warn('SMTP credentials are not configured; skipping verification email.');
    return false;
  }

  const verifyUrl = `${getAppBaseUrl()}/verify-email?token=${encodeURIComponent(token)}`;
  const safeName = escapeHtml(fullName || username || 'bạn');
  const safeUsername = username ? escapeHtml(username) : '';

  const mailOptions = {
    from: user,
    to: email,
    subject: 'Xác thực email tài khoản MBTI Career Test',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 10px;">
        <h1 style="color: #2563eb;">Xác thực email tài khoản</h1>
        <p>Xin chào <strong>${safeName}</strong>,</p>
        ${safeUsername ? `<p>Cảm ơn bạn đã đăng ký tài khoản với tên đăng nhập: <strong>${safeUsername}</strong>.</p>` : '<p>Cảm ơn bạn đã đăng ký tài khoản tại MBTI Career Test.</p>'}
        <p>Vui lòng nhấn vào nút bên dưới để xác thực địa chỉ email của bạn:</p>
        <p style="margin: 24px 0;">
          <a href="${verifyUrl}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">
            Xác thực email ngay
          </a>
        </p>
        <p style="font-size: 13px; color: #6b7280;">Hoặc mở đường dẫn: ${verifyUrl}</p>
        <p>Liên kết này sẽ hết hạn sau 24 giờ.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending verification email:', error);
    return false;
  }
}

/**
 * Sends a one-time password reset link to the user's email address.
 */
export async function sendPasswordResetEmail(email: string, token: string): Promise<boolean> {
  const transporter = createTransporter();
  const { user } = getSmtpConfig();
  if (!transporter || !user) {
    console.warn('SMTP credentials are not configured; skipping password reset email.');
    return false;
  }

  const resetUrl = `${getAppBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;

  const mailOptions = {
    from: user,
    to: email,
    subject: 'Đặt lại mật khẩu - MBTI Career Test',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 10px;">
        <h1 style="color: #2563eb;">Đặt lại mật khẩu</h1>
        <p>Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản MBTI Career Test.</p>
        <p>Vui lòng nhấn vào nút bên dưới để tạo mật khẩu mới:</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">
            Đặt lại mật khẩu
          </a>
        </p>
        <p>Liên kết này chỉ sử dụng được một lần và sẽ hết hạn sau 1 giờ.</p>
        <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
}

/**
 * Sends a security notification email after a successful password change.
 */
export async function sendPasswordChangeNotificationEmail(
  email: string,
  userName?: string
): Promise<boolean> {
  const transporter = createTransporter();
  const { user } = getSmtpConfig();
  if (!transporter || !user) {
    console.warn('SMTP credentials are not configured; skipping password change notification email.');
    return false;
  }

  const currentTime = new Date().toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const safeUser = escapeHtml(userName || 'bạn');
  const safeEmail = escapeHtml(email);

  const mailOptions = {
    from: user,
    to: email,
    subject: 'Thông báo bảo mật: Mật khẩu đã được thay đổi',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #2E7D32; margin-bottom: 8px;">Thông báo bảo mật</h1>
          <p style="color: #666; font-size: 16px;">Mật khẩu tài khoản của bạn đã được thay đổi</p>
        </div>
        <div style="background-color: #E8F5E8; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
          <h2 style="color: #2E7D32; margin-top: 0;">Xin chào ${safeUser}!</h2>
          <p style="margin: 0; line-height: 1.6;">
            Mật khẩu cho tài khoản MBTI Career Test của bạn vừa được cập nhật thành công.
          </p>
        </div>
        <div style="background-color: #F5F5F5; padding: 14px; border-radius: 6px; margin-bottom: 16px;">
          <strong>Thời gian:</strong> ${currentTime}<br>
          <strong>Email tài khoản:</strong> ${safeEmail}
        </div>
        <div style="text-align: center; margin-bottom: 16px;">
          <a href="${getAppBaseUrl()}/login"
             style="background-color: #2563eb; color: white; padding: 12px 28px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">
            Đăng nhập ngay
          </a>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending password change notification email:', error);
    return false;
  }
}
