'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Container,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Divider,
  Chip,
} from '@mui/material';
import {
  People,
  Quiz,
  Psychology,
  Work,
  TrendingUp,
  AdminPanelSettings,
} from '@mui/icons-material';

interface AdminStats {
  totalUsers: number;
  totalTestsCompleted: number;
  totalQuestions: number;
  totalPersonalityTypes: number;
  totalCareers: number;
  recentTestsCount: number;
  growthPercentage: number;
}

interface DistributionItem {
  name: string;
  value: number;
}

interface RecentUserItem {
  _id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
}

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [distribution, setDistribution] = useState<DistributionItem[]>([]);
  const [recentUsers, setRecentUsers] = useState<RecentUserItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, distRes, recentRes] = await Promise.all([
        fetch('/api/admin/stats', { credentials: 'include' }),
        fetch('/api/admin/stats/mbti-distribution', { credentials: 'include' }),
        fetch('/api/admin/users/recent', { credentials: 'include' }),
      ]);

      if (!statsRes.ok) {
        throw new Error('Failed to fetch admin stats');
      }

      const statsData = await statsRes.json();
      setStats(statsData);

      if (distRes.ok) {
        const distData = await distRes.json();
        setDistribution(Array.isArray(distData) ? distData : []);
      }

      if (recentRes.ok) {
        const recentData = await recentRes.json();
        setRecentUsers(Array.isArray(recentData) ? recentData : []);
      }
    } catch (err) {
      setError('Không thể tải dữ liệu thống kê');
      console.error('Error fetching admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  const maxDistValue = distribution.reduce((max, item) => Math.max(max, item.value), 1);

  return (
    <Container maxWidth="lg" sx={{ mt: 2, mb: 4 }}>
      <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }} fontWeight={700}>
        <AdminPanelSettings color="primary" />
        Tổng quan hệ thống
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <People color="primary" fontSize="large" />
                <Box>
                  <Typography variant="subtitle1" color="text.secondary">
                    Người dùng
                  </Typography>
                  <Typography variant="h4" fontWeight={700}>
                    {stats?.totalUsers || 0}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Tổng số tài khoản
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <Quiz color="secondary" fontSize="large" />
                <Box>
                  <Typography variant="subtitle1" color="text.secondary">
                    Bài test đã lưu
                  </Typography>
                  <Typography variant="h4" fontWeight={700}>
                    {stats?.totalTestsCompleted || 0}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Tổng kết quả đã lưu
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <Psychology color="success" fontSize="large" />
                <Box>
                  <Typography variant="subtitle1" color="text.secondary">
                    Câu hỏi hoạt động
                  </Typography>
                  <Typography variant="h4" fontWeight={700}>
                    {stats?.totalQuestions || 0}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Câu hỏi đang mở
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <Work color="warning" fontSize="large" />
                <Box>
                  <Typography variant="subtitle1" color="text.secondary">
                    Nghề nghiệp
                  </Typography>
                  <Typography variant="h4" fontWeight={700}>
                    {stats?.totalCareers || 0}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Gợi ý nghề nghiệp
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom fontWeight={600}>
              Hoạt động gần đây (30 ngày)
            </Typography>
            <Box display="flex" alignItems="center" gap={2} mb={2}>
              <TrendingUp color="success" fontSize="large" />
              <Box>
                <Typography variant="h4" color="success.main" fontWeight={700}>
                  +{stats?.growthPercentage || 0}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Tăng trưởng người dùng trong 30 ngày qua
                </Typography>
              </Box>
            </Box>
            <Typography variant="body1">
              <strong>{stats?.recentTestsCount || 0}</strong> bài test đã được lưu trong 30 ngày qua
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Số lượng nhóm tính cách MBTI: <strong>{stats?.totalPersonalityTypes || 0}</strong>
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom fontWeight={600}>
              Phân bố kết quả MBTI
            </Typography>
            {distribution.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Chưa có bài test nào được lưu vào cơ sở dữ liệu.
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1 }}>
                {distribution.slice(0, 6).map((item) => (
                  <Box key={item.name}>
                    <Box display="flex" justifyContent="space-between" mb={0.5}>
                      <Typography variant="body2" fontWeight={600}>
                        {item.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {item.value} lượt
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={(item.value / maxDistValue) * 100}
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom fontWeight={600}>
              Người dùng mới gần đây
            </Typography>
            <Divider sx={{ mb: 1 }} />
            {recentUsers.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Chưa có người dùng nào.
              </Typography>
            ) : (
              <List dense>
                {recentUsers.slice(0, 5).map((u) => (
                  <ListItem
                    key={u._id}
                    secondaryAction={
                      <Chip
                        label={u.role === 'admin' ? 'Quản trị viên' : 'Người dùng'}
                        size="small"
                        color={u.role === 'admin' ? 'secondary' : 'default'}
                      />
                    }
                  >
                    <ListItemText
                      primary={u.username}
                      secondary={`${u.email} • Tham gia ${new Date(u.createdAt).toLocaleDateString('vi-VN')}`}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}
