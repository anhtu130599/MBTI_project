'use client';

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Chip,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Button,
  Divider,
  CircularProgress,
  Alert,
  LinearProgress,
  Stack,
} from '@mui/material';
import {
  CheckCircleOutline,
  HighlightOff,
  Psychology,
  Work,
  TrendingUp,
  School,
  Save,
  FavoriteBorder,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { PersonalityDetailInfo } from '@/core/domain/entities/MBTIDimensionInfo';
import { getCareerGuidance } from '@/shared/data/careerGuidanceData';

interface TraitPercentages {
  E: number;
  I: number;
  S: number;
  N: number;
  T: number;
  F: number;
  J: number;
  P: number;
}

interface ExtendedPersonalityInfo extends PersonalityDetailInfo {
  available_careers: Array<{
    id: string;
    title: string;
    description: string;
    industry: string;
    salaryRange: {
      min: number;
      max: number;
      currency: string;
    };
    requiredSkills: string[];
    educationLevel: string;
    experienceLevel: string;
    workEnvironment: string;
    location: string;
    jobOutlook: string;
  }>;
  actual_percentages?: TraitPercentages;
  actual_scores?: TraitPercentages;
  total_questions?: number;
  isLoggedIn?: boolean;
}

interface TestResultData {
  personality: PersonalityDetailInfo;
  careers: Array<{
    _id: string;
    title: string;
    description: string;
    industry?: string;
    salaryRange?: { min: number; max: number; currency: string };
    requiredSkills?: string[];
    educationLevel?: string;
    experienceLevel?: string;
    workEnvironment?: string;
    location?: string;
    jobOutlook?: string;
  }>;
}

function TestResultContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [result, setResult] = useState<ExtendedPersonalityInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [autoSaved, setAutoSaved] = useState(false);
  const [hasAutoSaved, setHasAutoSaved] = useState(false);
  const [isAlreadySaved, setIsAlreadySaved] = useState(false);

  const typeParam = searchParams.get('type');
  const resultIdParam = searchParams.get('resultId');
  const fromHistory = searchParams.get('fromHistory') === '1';

  const checkAuthStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', { credentials: 'include' });
      const authenticated = response.ok;
      setIsLoggedIn((prev) => {
        if (!prev && authenticated) {
          sessionStorage.setItem('wasLoggedOut', 'true');
        }
        return authenticated;
      });
      sessionStorage.setItem('wasGuestUser', authenticated ? 'false' : 'true');
    } catch {
      setIsLoggedIn(false);
      sessionStorage.setItem('wasGuestUser', 'true');
    }
  }, []);

  const fetchPersonalityResult = useCallback(
    async (type: string, historyResultId: string | null) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/test/result/${type.toUpperCase()}`);
        if (!response.ok) {
          throw new Error('Không thể tải kết quả');
        }
        const data: { success: boolean; data: TestResultData } = await response.json();

        let actualData: {
          percentages?: TraitPercentages;
          scores?: TraitPercentages;
          total_questions?: number;
          type?: string;
          isLoggedIn?: boolean;
        } | null = null;

        if (historyResultId) {
          try {
            const histRes = await fetch(
              `/api/users/test-history?id=${encodeURIComponent(historyResultId)}`,
              { credentials: 'include' }
            );
            if (histRes.ok) {
              const histItem = await histRes.json();
              actualData = {
                percentages: histItem.percentages,
                scores: histItem.scores,
                total_questions: histItem.totalQuestions,
                type: histItem.personalityType,
                isLoggedIn: true,
              };
            }
          } catch (histErr) {
            console.error('Error loading specific history record:', histErr);
          }
        } else if (!fromHistory) {
          try {
            const saved = localStorage.getItem('last_test_result');
            if (saved) {
              const parsed = JSON.parse(saved);
              if (parsed.type === type.toUpperCase()) {
                actualData = parsed;
              }
            }
          } catch (parseErr) {
            console.error('Error parsing localStorage data:', parseErr);
          }
        }

        setResult({
          ...data.data.personality,
          available_careers: (data.data.careers || []).map((career) => ({
            id: career._id,
            title: career.title,
            description: career.description,
            industry: career.industry || '',
            salaryRange: career.salaryRange || { min: 0, max: 0, currency: 'VND' },
            requiredSkills: career.requiredSkills || [],
            educationLevel: career.educationLevel || '',
            experienceLevel: career.experienceLevel || '',
            workEnvironment: career.workEnvironment || '',
            location: career.location || '',
            jobOutlook: career.jobOutlook || '',
          })),
          actual_percentages: actualData?.percentages,
          actual_scores: actualData?.scores,
          total_questions: actualData?.total_questions,
          isLoggedIn: actualData?.isLoggedIn,
        });
      } catch (err) {
        console.error('Error fetching result:', err);
        setError('Không thể tải kết quả. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    },
    [fromHistory]
  );

  const saveToHistory = useCallback(async () => {
    if (!isLoggedIn) {
      sessionStorage.setItem('wasGuestUser', 'true');
      window.location.href =
        '/login?redirect=' + encodeURIComponent(window.location.pathname + window.location.search);
      return;
    }

    if (!result?.actual_percentages || !result?.actual_scores) {
      toast.error('Không có dữ liệu test thực tế để lưu. Vui lòng làm lại bài test.');
      return;
    }

    if (saveSuccess || isAlreadySaved) {
      return;
    }

    setIsSaving(true);
    try {
      const testData = JSON.parse(localStorage.getItem('last_test_result') || '{}');
      const lastAnswers = JSON.parse(localStorage.getItem('last_test_answers') || '{}');

      if (!testData.type) {
        throw new Error('Không tìm thấy dữ liệu test');
      }

      const response = await fetch('/api/test/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          testResult: testData,
          answers: lastAnswers,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSaveSuccess(true);
        setIsAlreadySaved(true);
        if (!autoSaved) {
          toast.success(data.message || 'Kết quả đã được lưu thành công!');
        }
      } else if (data.requireLogin) {
        window.location.href =
          '/login?redirect=' + encodeURIComponent(window.location.pathname + window.location.search);
      } else {
        throw new Error(data.error || 'Không thể lưu kết quả');
      }
    } catch (err) {
      console.error('Save error:', err);
      toast.error('Có lỗi xảy ra khi lưu kết quả. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  }, [isLoggedIn, result, saveSuccess, isAlreadySaved, autoSaved]);

  useEffect(() => {
    if (!typeParam) {
      setError('Thiếu thông tin loại tính cách MBTI. Vui lòng làm bài kiểm tra để xem kết quả.');
      setLoading(false);
      return;
    }
    fetchPersonalityResult(typeParam, resultIdParam);
    checkAuthStatus();
  }, [typeParam, resultIdParam, fetchPersonalityResult, checkAuthStatus]);

  useEffect(() => {
    const checkIfAlreadySaved = async () => {
      if (fromHistory) {
        setIsAlreadySaved(true);
        return;
      }
      if (!isLoggedIn || !result?.type || !result?.actual_percentages) return;

      try {
        const response = await fetch('/api/users/test-history', { credentials: 'include' });
        if (!response.ok) return;
        const history = await response.json();
        if (!Array.isArray(history)) return;

        const savedTestData = localStorage.getItem('last_test_result');
        let testTimestamp: string | null = null;
        if (savedTestData) {
          try {
            testTimestamp = JSON.parse(savedTestData).timestamp || null;
          } catch {
            testTimestamp = null;
          }
        }

        const isSaved = history.some(
          (item: { personalityType: string; createdAt?: string; percentages?: unknown }) => {
            if (item.personalityType !== result.type) return false;
            if (testTimestamp && item.createdAt) {
              const timeDiff = Math.abs(
                new Date(item.createdAt).getTime() - new Date(testTimestamp).getTime()
              );
              return timeDiff < 5 * 60 * 1000;
            }
            if (item.percentages && result.actual_percentages) {
              return JSON.stringify(item.percentages) === JSON.stringify(result.actual_percentages);
            }
            return false;
          }
        );

        if (isSaved) {
          setIsAlreadySaved(true);
        }
      } catch (err) {
        console.error('Error checking if result is saved:', err);
      }
    };

    checkIfAlreadySaved();
  }, [isLoggedIn, result, fromHistory]);

  useEffect(() => {
    const handleStorageChange = () => {
      const wasLoggedOut = sessionStorage.getItem('wasLoggedOut');
      const wasGuestUser = sessionStorage.getItem('wasGuestUser');

      if (
        wasLoggedOut === 'true' &&
        wasGuestUser === 'true' &&
        isLoggedIn &&
        result?.actual_percentages &&
        !hasAutoSaved &&
        !fromHistory
      ) {
        sessionStorage.removeItem('wasLoggedOut');
        sessionStorage.removeItem('wasGuestUser');
        setAutoSaved(true);
        setHasAutoSaved(true);
        setTimeout(() => {
          saveToHistory();
        }, 500);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    handleStorageChange();
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [isLoggedIn, result, hasAutoSaved, fromHistory, saveToHistory]);

  const getTraitPercentage = (trait: string) => {
    if (!result) return 0;
    if (result.actual_percentages) {
      return result.actual_percentages[trait as keyof TraitPercentages] ?? 0;
    }
    return result.trait_percentages?.[trait as keyof TraitPercentages] ?? 0;
  };

  const getDominantTrait = (traitA: string, traitB: string) => {
    const percentageA = getTraitPercentage(traitA);
    const percentageB = getTraitPercentage(traitB);
    return percentageA >= percentageB ? traitA : traitB;
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 70) return 'success';
    if (percentage >= 40) return 'warning';
    return 'error';
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh" gap={2}>
          <CircularProgress />
          <Typography>Đang tải kết quả...</Typography>
        </Box>
      </Container>
    );
  }

  if (error || !result) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error || 'Không tìm thấy kết quả'}
        </Alert>
        <Button variant="contained" onClick={() => router.push('/test')}>
          Làm bài kiểm tra MBTI
        </Button>
      </Container>
    );
  }

  const careerDetails = getCareerGuidance(result.type);
  const strengths =
    result.strengths && result.strengths.length > 0
      ? result.strengths.map((s) =>
          typeof s === 'string' ? s : s.title ? `${s.title}: ${s.description}` : s.description
        )
      : careerDetails?.keyStrengths || [];
  const weaknesses =
    result.weaknesses && result.weaknesses.length > 0
      ? result.weaknesses.map((w) =>
          typeof w === 'string' ? w : w.title ? `${w.title}: ${w.description}` : w.description
        )
      : careerDetails?.developmentAreas || [];
  const developmentAdvice =
    result.development_advice && result.development_advice.length > 0
      ? result.development_advice
      : careerDetails?.careerTips || [];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Congratulations Section */}
      <Card
        sx={{
          mb: 4,
          background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
          color: 'white',
        }}
      >
        <CardContent sx={{ textAlign: 'center', py: 5 }}>
          <CheckCircleOutline sx={{ fontSize: 56, mb: 1.5 }} />
          <Typography variant="h3" component="h1" gutterBottom fontWeight="bold">
            {fromHistory ? 'Chi tiết kết quả MBTI' : 'Chúc mừng!'}
          </Typography>
          <Typography variant="h5" sx={{ mb: 2, opacity: 0.92 }}>
            {fromHistory ? 'Kết quả đã lưu trong lịch sử của bạn' : 'Bạn đã hoàn thành bài kiểm tra MBTI'}
          </Typography>
          <Box
            sx={{
              background: 'rgba(255,255,255,0.2)',
              borderRadius: 2,
              px: 3,
              py: 1.5,
              display: 'inline-block',
            }}
          >
            <Typography variant="h4" fontWeight="bold">
              {result.type} - {result.name}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Personality Description */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box display="flex" alignItems="center" mb={2}>
            <Psychology sx={{ mr: 1.5, color: 'primary.main' }} />
            <Typography variant="h5" fontWeight="bold">
              Mô tả tính cách
            </Typography>
          </Box>
          <Typography variant="body1" paragraph sx={{ fontSize: '1.05rem', lineHeight: 1.8 }}>
            {result.description}
          </Typography>
          <Alert severity="info" sx={{ mt: 2 }}>
            <Typography variant="body2">
              <strong>Ghi chú:</strong> {result.note}
            </Typography>
          </Alert>
        </CardContent>
      </Card>

      {/* MBTI Dimensions Progress */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={3}>
            <Box display="flex" alignItems="center">
              <TrendingUp sx={{ mr: 1.5, color: 'primary.main' }} />
              <Typography variant="h5" fontWeight="bold">
                Tỷ lệ phần trăm các xu hướng MBTI
              </Typography>
            </Box>
            {result.actual_percentages && (
              <Chip
                icon={<CheckCircleOutline />}
                label={`Dựa trên ${result.total_questions || 0} câu trả lời của bạn`}
                color="success"
                size="small"
              />
            )}
          </Box>

          {!result.actual_percentages && (
            <Alert severity="info" sx={{ mb: 3 }}>
              <Typography variant="body2">
                <strong>Lưu ý:</strong> Đây là dữ liệu tham khảo cho loại tính cách {result.type}. Để có
                tỷ lệ chính xác theo bài làm của bạn, vui lòng làm lại bài test.
              </Typography>
            </Alert>
          )}

          {(result.dimensions || []).map((dimension, index) => {
            const traitA = dimension.trait_a;
            const traitB = dimension.trait_b;
            const percentageA = getTraitPercentage(traitA.id);
            const percentageB = getTraitPercentage(traitB.id);
            const dominant = getDominantTrait(traitA.id, traitB.id);

            return (
              <Box key={index} sx={{ mb: 4 }}>
                <Typography variant="h6" gutterBottom fontWeight={600}>
                  {dimension.dimension_name_vi}
                </Typography>

                <Grid container spacing={3}>
                  {[
                    { trait: traitA, pct: percentageA },
                    { trait: traitB, pct: percentageB },
                  ].map(({ trait, pct }) => (
                    <Grid item xs={12} md={6} key={trait.id}>
                      <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
                        <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb={2} flexWrap="wrap">
                          <Typography variant="subtitle1" fontWeight="bold">
                            {trait.name_en} - {trait.name_vi}
                          </Typography>
                          {dominant === trait.id && (
                            <Chip label="Xu hướng chính" color="primary" size="small" />
                          )}
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          color={getProgressColor(pct)}
                          sx={{ height: 8, borderRadius: 4, mb: 2 }}
                        />
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                          {pct}% - {trait.description}
                        </Typography>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                          {(trait.keywords || []).map((keyword, idx) => (
                            <Chip key={idx} label={keyword} size="small" variant="outlined" />
                          ))}
                        </Stack>
                        {trait.examples && trait.examples.length > 0 && (
                          <Box mt={2}>
                            <Typography variant="body2" color="text.secondary">
                              <strong>Ví dụ:</strong> {trait.examples.join(', ')}
                            </Typography>
                          </Box>
                        )}
                      </Paper>
                    </Grid>
                  ))}
                </Grid>

                {index < result.dimensions.length - 1 && <Divider sx={{ mt: 3 }} />}
              </Box>
            );
          })}
        </CardContent>
      </Card>

      {/* Career Guidance Section */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box display="flex" alignItems="center" mb={2}>
            <Work sx={{ mr: 1.5, color: 'primary.main' }} />
            <Typography variant="h5" fontWeight="bold">
              Định hướng nghề nghiệp chi tiết
            </Typography>
          </Box>

          {result.available_careers && result.available_careers.length > 0 && (
            <Box mb={4}>
              <Typography variant="h6" color="primary.main" gutterBottom fontWeight={600}>
                Ngành nghề phù hợp
              </Typography>
              <Grid container spacing={3}>
                {result.available_careers.map((career) => (
                  <Grid item xs={12} md={6} key={career.id}>
                    <Paper
                      elevation={2}
                      sx={{
                        p: 3,
                        borderLeft: '4px solid',
                        borderColor: 'primary.main',
                        height: '100%',
                      }}
                    >
                      <Typography variant="h6" fontWeight="bold" gutterBottom>
                        {career.title}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1.5 }}>
                        {career.description}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Ngành:</strong> {career.industry}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Mức lương:</strong> {career.salaryRange.min.toLocaleString('vi-VN')} -{' '}
                        {career.salaryRange.max.toLocaleString('vi-VN')} {career.salaryRange.currency}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Môi trường:</strong> {career.workEnvironment}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Triển vọng:</strong> {career.jobOutlook}
                      </Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          {/* Balanced 2x2 Grid: Strengths, Weaknesses, Development Advice, Relationship Analysis */}
          <Box mb={4}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" mb={1}>
                      <CheckCircleOutline sx={{ color: 'success.main', mr: 1 }} />
                      <Typography variant="h6" fontWeight="bold">
                        Điểm mạnh
                      </Typography>
                    </Box>
                    <List dense>
                      {strengths.map((s, i) => (
                        <ListItem key={i}>
                          <ListItemIcon>
                            <CheckCircleOutline color="success" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={<Typography variant="body2">{s}</Typography>} />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" mb={1}>
                      <HighlightOff sx={{ color: 'error.main', mr: 1 }} />
                      <Typography variant="h6" fontWeight="bold">
                        Điểm yếu
                      </Typography>
                    </Box>
                    <List dense>
                      {weaknesses.map((s, i) => (
                        <ListItem key={i}>
                          <ListItemIcon>
                            <HighlightOff color="error" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={<Typography variant="body2">{s}</Typography>} />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" mb={1}>
                      <Psychology sx={{ color: 'warning.main', mr: 1 }} />
                      <Typography variant="h6" fontWeight="bold">
                        Lời khuyên phát triển
                      </Typography>
                    </Box>
                    <List dense>
                      {developmentAdvice.map((s, i) => (
                        <ListItem key={i}>
                          <ListItemIcon>
                            <Psychology color="warning" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={<Typography variant="body2">{s}</Typography>} />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" mb={1}>
                      <FavoriteBorder sx={{ color: 'secondary.main', mr: 1 }} />
                      <Typography variant="h6" fontWeight="bold">
                        Mối quan hệ &amp; Giao tiếp
                      </Typography>
                    </Box>
                    {result.relationship_analysis?.interaction_style && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        {result.relationship_analysis.interaction_style}
                      </Typography>
                    )}
                    <List dense>
                      {(result.relationship_analysis?.improvement_tips || []).map((tip, i) => (
                        <ListItem key={i}>
                          <ListItemIcon>
                            <CheckCircleOutline color="secondary" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={<Typography variant="body2">{tip}</Typography>} />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>

          {careerDetails ? (
            <Box>
              <Box mb={3}>
                <Typography variant="h6" gutterBottom color="primary.main" fontWeight={600}>
                  Tổng quan nghề nghiệp cho {careerDetails.personalityType}
                </Typography>
                <Typography variant="body1" paragraph>
                  {careerDetails.overview}
                </Typography>
              </Box>

              {(result.work_environment_preferred || careerDetails.workEnvironment?.preferred) && (
                <Grid container spacing={2} alignItems="stretch">
                  <Grid item xs={12} md={6}>
                    <Paper
                      elevation={2}
                      sx={{ p: 3, backgroundColor: 'success.main', color: 'white', height: '100%' }}
                    >
                      <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                        ✓ Môi trường phù hợp
                      </Typography>
                      <Typography variant="body2">
                        {result.work_environment_preferred || careerDetails.workEnvironment?.preferred}
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Paper
                      elevation={2}
                      sx={{ p: 3, backgroundColor: 'error.main', color: 'white', height: '100%' }}
                    >
                      <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                        ✗ Môi trường nên tránh
                      </Typography>
                      <Typography variant="body2">
                        {result.work_environment_avoid || careerDetails.workEnvironment?.avoid}
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>
              )}

              <Grid container spacing={2} alignItems="stretch" mt={1}>
                <Grid item xs={12} md={6}>
                  <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
                    <Typography variant="h6" gutterBottom fontWeight={600}>
                      Mức lương tham khảo (Việt Nam)
                    </Typography>
                    <Typography variant="body2" gutterBottom>
                      <strong>Mới vào nghề:</strong> {careerDetails.salary_ranges.entry}
                    </Typography>
                    <Typography variant="body2" gutterBottom>
                      <strong>Có kinh nghiệm:</strong> {careerDetails.salary_ranges.mid}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Cấp cao:</strong> {careerDetails.salary_ranges.senior}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
                    <Typography variant="h6" gutterBottom fontWeight={600}>
                      Triển vọng ngành
                    </Typography>
                    <Typography variant="body2">{careerDetails.industry_outlook}</Typography>
                  </Paper>
                </Grid>
              </Grid>
            </Box>
          ) : (
            <Box>
              <Typography variant="h6" gutterBottom>
                Nhóm ngành nghề phù hợp
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
                {result.career_guidance?.suitable_fields?.map((field, index) => (
                  <Chip key={index} label={field} color="primary" />
                ))}
              </Stack>
              <Typography variant="h6" gutterBottom>
                Kỹ năng cần cải thiện
              </Typography>
              <Grid container spacing={2}>
                {result.career_guidance?.improvement_skills?.map((skill, index) => (
                  <Grid item xs={12} sm={6} key={index}>
                    <Paper elevation={1} sx={{ p: 2 }}>
                      <Typography variant="body2">• {skill}</Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Save Status Alerts */}
      {!fromHistory && saveSuccess && (
        <Alert severity="success" sx={{ mb: 3 }} className="no-print">
          Đã lưu kết quả vào lịch sử tài khoản thành công!
        </Alert>
      )}

      {!fromHistory && autoSaved && (
        <Alert severity="success" sx={{ mb: 3 }} className="no-print">
          <Typography variant="body2">
            <strong>Chào mừng trở lại!</strong> Kết quả test của bạn đã được tự động lưu vào lịch sử tài khoản.
          </Typography>
        </Alert>
      )}

      {!fromHistory && isAlreadySaved && !saveSuccess && (
        <Alert severity="success" sx={{ mb: 3 }} className="no-print">
          <Typography variant="body2">
            <strong>Kết quả đã lưu:</strong> Kết quả test này đã được lưu trong lịch sử tài khoản của bạn.
          </Typography>
        </Alert>
      )}

      {!fromHistory && !isLoggedIn && result.actual_percentages && (
        <Alert severity="info" sx={{ mb: 3 }} className="no-print">
          <Typography variant="body2">
            <strong>Lưu ý:</strong> Bạn chưa đăng nhập. Để lưu kết quả vào lịch sử tài khoản, vui lòng
            sử dụng nút &quot;Đăng nhập và lưu kết quả&quot; bên dưới.
          </Typography>
        </Alert>
      )}

      {!fromHistory && isLoggedIn && result.actual_percentages && !saveSuccess && !isAlreadySaved && (
        <Alert severity="info" sx={{ mb: 3 }} className="no-print">
          <Typography variant="body2">
            <strong>Lưu kết quả:</strong> Bạn đã đăng nhập. Nhấn nút &quot;Lưu vào lịch sử tài khoản&quot; bên dưới để lưu kết quả.
          </Typography>
        </Alert>
      )}

      {/* Action Buttons */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        justifyContent="center"
        mt={4}
        className="no-print"
      >
        {!fromHistory && result.actual_percentages && !isAlreadySaved && (
          <Button
            variant="contained"
            size="large"
            startIcon={isSaving ? <CircularProgress size={20} color="inherit" /> : <Save />}
            onClick={saveToHistory}
            disabled={isSaving || saveSuccess}
            color={saveSuccess ? 'success' : isLoggedIn ? 'primary' : 'secondary'}
          >
            {isSaving
              ? 'Đang lưu...'
              : saveSuccess
                ? 'Đã lưu thành công'
                : isLoggedIn
                  ? 'Lưu vào lịch sử tài khoản'
                  : 'Đăng nhập và lưu kết quả'}
          </Button>
        )}

        <Button
          variant="contained"
          size="large"
          startIcon={<School />}
          onClick={() => router.push('/careers')}
        >
          Khám phá thêm nghề nghiệp
        </Button>
        <Button variant="outlined" size="large" onClick={() => window.print()}>
          In kết quả
        </Button>
      </Stack>
    </Container>
  );
}

export default function TestResultPage() {
  return (
    <Suspense
      fallback={
        <Container maxWidth="lg" sx={{ py: 8 }}>
          <Box display="flex" justifyContent="center">
            <CircularProgress />
          </Box>
        </Container>
      }
    >
      <TestResultContent />
    </Suspense>
  );
}
