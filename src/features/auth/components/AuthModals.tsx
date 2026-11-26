'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Tabs,
  Tab,
  Box,
} from '@mui/material';
import toast from 'react-hot-toast';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

interface AuthModalsProps {
  open: boolean;
  onClose: () => void;
  initialTab?: 'login' | 'register';
  onLoginSuccess?: () => void;
  onRegisterSuccess?: () => void;
}

export const AuthModals: React.FC<AuthModalsProps> = ({
  open,
  onClose,
  initialTab = 'login',
  onLoginSuccess,
  onRegisterSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  const handleTabChange = (_: React.SyntheticEvent, newValue: 'login' | 'register') => {
    setActiveTab(newValue);
  };

  const handleLogin = async (data: { username: string; password: string }) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });

      const responseData = await response.json();
      if (!response.ok || !responseData.success) {
        throw new Error(responseData.error || responseData.message || 'Đăng nhập thất bại');
      }

      toast.success('Đăng nhập thành công!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterComplete = () => {
    toast.success('Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.');
    onRegisterSuccess?.();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          centered
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="Đăng nhập" value="login" />
          <Tab label="Đăng ký" value="register" />
        </Tabs>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          {activeTab === 'login' ? (
            <LoginForm
              onSubmit={handleLogin}
              isLoading={isLoading}
              onSuccess={onLoginSuccess}
            />
          ) : (
            <RegisterForm onSuccess={handleRegisterComplete} />
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default AuthModals;
