'use client';

import React from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { Container, Paper, Typography, Box, Link } from '@mui/material';
import toast from 'react-hot-toast';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import { ROUTES } from '@/shared/constants';

export default function RegisterPage() {
  const router = useRouter();

  const handleSuccess = () => {
    toast.success('Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('auth-changed'));
    }
    router.push(ROUTES.HOME);
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom align="center" fontWeight={700}>
          Đăng ký tài khoản
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph align="center">
          Tạo tài khoản để lưu lịch sử làm bài và theo dõi hành trình nghề nghiệp của bạn
        </Typography>

        <RegisterForm onSuccess={handleSuccess} />

        <Box textAlign="center" mt={2}>
          <Link component={NextLink} href={ROUTES.LOGIN} variant="body2">
            Đã có tài khoản? Đăng nhập ngay
          </Link>
        </Box>
      </Paper>
    </Container>
  );
}
