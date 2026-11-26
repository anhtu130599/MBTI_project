'use client';

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  Divider,
  TextField,
  Button,
  Box,
  CircularProgress,
  Alert,
  Avatar,
  Stack,
  Typography,
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import toast from 'react-hot-toast';
import { userService } from '@/features/user/services/userService';

export default function ProfileSettingsPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchUser = async () => {
    try {
      const response = await fetch('/api/auth/me', { credentials: 'include' });
      if (response.ok) {
        const userData = await response.json();
        setFirstName(userData.data?.firstName || '');
        setLastName(userData.data?.lastName || '');
        setEmail(userData.data?.email || '');
        setAvatarUrl(userData.data?.avatar || '');
      }
    } catch (err) {
      console.error('Failed to fetch user:', err);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Ảnh đại diện không được vượt quá 2MB.');
      return;
    }

    setError(null);
    setAvatarFile(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (avatarFile) {
        const formData = new FormData();
        formData.append('firstName', firstName.trim());
        formData.append('lastName', lastName.trim());
        formData.append('avatar', avatarFile);
        await userService.updateProfile(formData);
      } else {
        await userService.updateProfile({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        });
      }

      setSuccess('Hồ sơ đã được cập nhật thành công!');
      toast.success('Cập nhật hồ sơ thành công!');
      setAvatarFile(null);
      await fetchUser();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth-changed'));
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Có lỗi xảy ra khi cập nhật hồ sơ.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Cập nhật hồ sơ"
        subheader="Chỉnh sửa thông tin cá nhân và ảnh đại diện của bạn"
      />
      <Divider />
      <CardContent>
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems="center" mb={2}>
            <Avatar
              src={previewUrl || avatarUrl || undefined}
              sx={{ width: 72, height: 72, bgcolor: 'primary.main', fontSize: 28 }}
            >
              {firstName ? firstName.charAt(0).toUpperCase() : 'U'}
            </Avatar>
            <Box>
              <Button
                variant="outlined"
                component="label"
                startIcon={<PhotoCameraIcon />}
                size="small"
              >
                Chọn ảnh đại diện
                <input
                  type="file"
                  hidden
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                />
              </Button>
              <Typography variant="caption" display="block" color="text.secondary" mt={0.5}>
                Chấp nhận JPG, PNG, WEBP — tối đa 2MB.
              </Typography>
            </Box>
          </Stack>

          <TextField
            fullWidth
            label="Tên"
            variant="outlined"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Họ"
            variant="outlined"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Email"
            variant="outlined"
            value={email}
            margin="normal"
            disabled
            helperText="Bạn không thể thay đổi địa chỉ email."
          />
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert>}
          <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="submit"
              variant="contained"
              disabled={isLoading}
              startIcon={isLoading ? <CircularProgress size={20} color="inherit" /> : null}
            >
              {isLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
