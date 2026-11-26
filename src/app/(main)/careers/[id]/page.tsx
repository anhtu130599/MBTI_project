'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Chip,
  CircularProgress,
  Alert,
  Button,
  Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useRouter } from 'next/navigation';

interface CareerDetail {
  _id: string;
  title: string;
  description: string;
  industry: string;
  salaryRange?: {
    min: number;
    max: number;
    currency: string;
  };
  requiredSkills?: string[];
  educationLevel?: string;
  experienceLevel?: string;
  personalityTypes?: string[];
  workEnvironment?: string;
  location?: string;
  jobOutlook?: string;
}

export default function CareerDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [career, setCareer] = useState<CareerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCareer = async () => {
      try {
        const res = await fetch(`/api/careers/${params.id}`);
        if (!res.ok) throw new Error('Không thể tải thông tin chi tiết nghề nghiệp');
        const data = await res.json();
        setCareer(data);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Đã xảy ra lỗi không xác định');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchCareer();
  }, [params.id]);

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error || !career) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/careers')} sx={{ mb: 3 }}>
          Quay lại danh sách nghề nghiệp
        </Button>
        <Alert severity="error">{error || 'Không tìm thấy nghề nghiệp'}</Alert>
      </Container>
    );
  }

  const salaryText = career.salaryRange
    ? `${career.salaryRange.min.toLocaleString('vi-VN')} - ${career.salaryRange.max.toLocaleString('vi-VN')} ${career.salaryRange.currency}`
    : 'Thỏa thuận';

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => router.back()}
        sx={{ mb: 3 }}
      >
        Quay lại
      </Button>

      <Paper elevation={3} sx={{ p: { xs: 3, md: 4 } }}>
        <Typography variant="h4" component="h1" gutterBottom fontWeight={700} color="primary.main">
          {career.title}
        </Typography>
        <Typography variant="body1" paragraph sx={{ lineHeight: 1.7 }}>
          {career.description}
        </Typography>

        <Divider sx={{ my: 3 }} />

        <Grid container spacing={4}>
          <Grid item xs={12} md={6}>
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                Nhóm tính cách phù hợp
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {(career.personalityTypes || []).map((type) => (
                  <Chip
                    key={type}
                    label={type}
                    component={Link}
                    href={`/personality-types/${type}`}
                    clickable
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Box>

            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                Kỹ năng cần thiết
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {(career.requiredSkills || []).map((skill) => (
                  <Chip
                    key={skill}
                    label={skill}
                    color="secondary"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Box>

            <Box>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                Thông tin cơ bản
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>Lĩnh vực:</strong> {career.industry || 'Chưa cập nhật'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>Mức lương tham khảo:</strong> {salaryText}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Yêu cầu học vấn:</strong> {career.educationLevel || 'Chưa cập nhật'}
              </Typography>
            </Box>
          </Grid>

          <Grid item xs={12} md={6}>
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                Kinh nghiệm &amp; Địa điểm
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <strong>Cấp bậc kinh nghiệm:</strong> {career.experienceLevel || 'Chưa cập nhật'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Địa điểm làm việc phổ biến:</strong> {career.location || 'Chưa cập nhật'}
              </Typography>
            </Box>

            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                Môi trường làm việc
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {career.workEnvironment || 'Chưa cập nhật'}
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                Triển vọng nghề nghiệp
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {career.jobOutlook || 'Chưa cập nhật'}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
}
