'use client';

import React, { useState, useEffect, useRef, createRef } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  CircularProgress,
  Grid,
  Card,
  CardContent,
  LinearProgress,
  Chip,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Divider,
  Alert,
  Paper,
} from '@mui/material';
import {
  CheckCircle,
  RadioButtonUnchecked,
  NavigateNext,
  NavigateBefore,
  Send,
  Quiz,
  Lock,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { TestQuestion } from '@/features/test/components/TestQuestion';
import { testService } from '@/features/test/services/testService';
import { Question } from '@/core/domain/entities/Question';

export default function TestQuestionsPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const mainContentRef = useRef<HTMLDivElement>(null);
  const questionListRef = useRef<HTMLDivElement>(null);
  const questionRefs = useRef<React.RefObject<HTMLLIElement>[]>([]);
  const hasMountedRef = useRef(false);

  if (questionRefs.current.length !== questions.length) {
    questionRefs.current = Array(questions.length)
      .fill(null)
      .map((_, i) => questionRefs.current[i] || createRef<HTMLLIElement>());
  }

  const fetchQuestions = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const fetchedQuestions = await testService.getQuestions();
      setQuestions(fetchedQuestions);
      if (fetchedQuestions.length === 0) {
        setLoadError('Hiện chưa có câu hỏi nào đang hoạt động trong hệ thống.');
      }
    } catch (error) {
      console.error('Failed to fetch questions:', error);
      setLoadError('Không thể tải danh sách câu hỏi. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  useEffect(() => {
    if (questions.length === 0) return;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    mainContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const timer = setTimeout(() => {
      questionRefs.current[currentQuestionIndex]?.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [currentQuestionIndex, questions.length]);

  const handleOptionSelect = (optionId: string) => {
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return;

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionId,
    }));
  };

  const handleNext = () => {
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return;

    if (!answers[currentQuestion.id]) {
      toast.error('Vui lòng trả lời câu hỏi hiện tại trước khi tiếp tục!');
      return;
    }

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
    }
  };

  const canNavigateToQuestion = (targetIndex: number) => {
    if (targetIndex === 0) return true;
    const isTargetAnswered = Boolean(answers[questions[targetIndex]?.id]);
    if (isTargetAnswered) return true;

    for (let i = 0; i < targetIndex; i++) {
      const questionId = questions[i]?.id;
      if (!answers[questionId]) {
        return false;
      }
    }
    return true;
  };

  const goToQuestion = (index: number) => {
    if (canNavigateToQuestion(index)) {
      setCurrentQuestionIndex(index);
    }
  };

  const handleSubmit = async () => {
    const unansweredQuestions = questions.filter((q) => !answers[q.id]);

    if (unansweredQuestions.length > 0) {
      toast.error(`Vui lòng trả lời tất cả câu hỏi! Còn ${unansweredQuestions.length} câu chưa trả lời.`);
      const firstUnansweredIndex = questions.findIndex((q) => !answers[q.id]);
      if (firstUnansweredIndex !== -1) {
        setCurrentQuestionIndex(firstUnansweredIndex);
      }
      return;
    }

    setSubmitting(true);
    try {
      const result = await testService.submitAnswers(answers);
      toast.success('Đã hoàn thành bài trắc nghiệm!');
      router.push(`/test/result?type=${result.personalityType || result.type}`);
    } catch (error) {
      console.error('Failed to submit answers:', error);
      toast.error('Có lỗi xảy ra khi gửi bài làm. Vui lòng thử lại!');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 8 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (loadError || questions.length === 0) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {loadError || 'Không có câu hỏi khả dụng.'}
        </Alert>
        <Button variant="contained" onClick={fetchQuestions}>
          Thử lại
        </Button>
      </Container>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const hasAnsweredCurrentQuestion = Boolean(currentQuestion && answers[currentQuestion.id]);
  const answeredCount = Object.keys(answers).length;
  const progressPercentage = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Grid container spacing={4}>
        {/* Main Content */}
        <Grid item xs={12} md={8} ref={mainContentRef} sx={{ scrollMarginTop: '88px' }}>
          <Box mb={4}>
            <Typography variant="h4" component="h1" gutterBottom align="center" fontWeight={700}>
              Bài kiểm tra MBTI
            </Typography>
            <Typography variant="subtitle1" color="text.secondary" paragraph align="center">
              Câu hỏi {currentQuestionIndex + 1} / {questions.length}
            </Typography>

            {/* Progress Bar */}
            <Box sx={{ mb: 3 }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="body2" color="text.secondary">
                  Tiến độ: {answeredCount}/{questions.length} câu
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {Math.round(progressPercentage)}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={progressPercentage}
                sx={{
                  height: 8,
                  borderRadius: 4,
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 4,
                  },
                }}
              />
            </Box>

            <Alert severity="info" sx={{ mb: 3 }}>
              <Typography variant="body2">
                Bạn đang làm câu {currentQuestionIndex + 1}. Hãy trả lời tuần tự từng câu để tiếp tục.
              </Typography>
            </Alert>

            {currentQuestion && (
              <TestQuestion
                question={currentQuestion}
                selectedOption={answers[currentQuestion.id] || null}
                onOptionSelect={handleOptionSelect}
              />
            )}

            <Box display="flex" justifyContent="space-between" mt={4}>
              <Button
                variant="outlined"
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0}
                startIcon={<NavigateBefore />}
              >
                Câu trước
              </Button>

              {isLastQuestion ? (
                <Button
                  variant="contained"
                  onClick={handleSubmit}
                  disabled={submitting || answeredCount < questions.length}
                  startIcon={<Send />}
                  color="success"
                  size="large"
                >
                  {submitting ? 'Đang xử lý...' : 'Hoàn thành bài test'}
                </Button>
              ) : (
                <Button
                  variant="contained"
                  onClick={handleNext}
                  endIcon={<NavigateNext />}
                  disabled={!hasAnsweredCurrentQuestion}
                >
                  Câu tiếp theo
                </Button>
              )}
            </Box>

            {!hasAnsweredCurrentQuestion && (
              <Alert severity="info" sx={{ mt: 2 }}>
                Vui lòng chọn một đáp án để tiếp tục câu hỏi tiếp theo.
              </Alert>
            )}
          </Box>
        </Grid>

        {/* Sidebar - Question Progress */}
        <Grid item xs={12} md={4}>
          <Card sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <Quiz sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6" fontWeight="bold">
                  Tiến độ bài làm
                </Typography>
              </Box>

              <Box mb={3}>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Chip label={`${answeredCount} đã làm`} color="success" size="small" />
                  <Chip label={`${questions.length - answeredCount} chưa làm`} color="default" size="small" />
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={progressPercentage}
                  sx={{ height: 6, borderRadius: 3 }}
                />
              </Box>

              <Divider sx={{ mb: 2 }} />

              <Box ref={questionListRef} sx={{ maxHeight: '55vh', overflowY: 'auto' }}>
                <Typography variant="subtitle2" gutterBottom>
                  Danh sách câu hỏi:
                </Typography>
                <List dense>
                  {questions.map((question, index) => {
                    if (!question || !question.id) return null;

                    const isAnswered = Boolean(answers[question.id]);
                    const isCurrent = index === currentQuestionIndex;
                    const isAccessible = canNavigateToQuestion(index);
                    const isLocked = !isAccessible;

                    return (
                      <ListItem key={question.id} disablePadding ref={questionRefs.current[index]}>
                        <ListItemButton
                          onClick={() => goToQuestion(index)}
                          selected={isCurrent}
                          disabled={isLocked}
                          sx={{
                            borderRadius: 1,
                            mb: 0.5,
                            backgroundColor: isCurrent ? 'action.selected' : 'transparent',
                            opacity: isLocked ? 0.5 : 1,
                            '&:hover': {
                              backgroundColor: isLocked ? 'transparent' : 'action.hover',
                            },
                            '&.Mui-disabled': {
                              opacity: 0.5,
                            },
                          }}
                        >
                          <ListItemIcon sx={{ minWidth: 32 }}>
                            {isLocked ? (
                              <Lock color="disabled" fontSize="small" />
                            ) : isAnswered ? (
                              <CheckCircle color="success" fontSize="small" />
                            ) : (
                              <RadioButtonUnchecked
                                color={isCurrent ? 'primary' : 'disabled'}
                                fontSize="small"
                              />
                            )}
                          </ListItemIcon>
                          <ListItemText
                            primary={`Câu ${index + 1}`}
                            secondary={
                              question.text.length > 30
                                ? `${question.text.substring(0, 30)}...`
                                : question.text
                            }
                            primaryTypographyProps={{
                              fontWeight: isCurrent ? 'bold' : 'normal',
                              color: isLocked ? 'text.disabled' : isCurrent ? 'primary' : 'inherit',
                            }}
                            secondaryTypographyProps={{
                              fontSize: '0.75rem',
                              color: isLocked ? 'text.disabled' : 'text.secondary',
                            }}
                          />
                        </ListItemButton>
                      </ListItem>
                    );
                  })}
                </List>
              </Box>

              <Divider sx={{ my: 2 }} />
              <Paper elevation={0} sx={{ p: 2, backgroundColor: 'grey.50' }}>
                <Typography variant="body2" color="text.secondary" align="center">
                  <strong>Lưu ý:</strong> Bạn cần trả lời tuần tự từng câu. Các câu chưa tới lượt sẽ bị khóa.
                </Typography>
              </Paper>

              {questions.length > 0 && answeredCount === questions.length && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    Hoàn thành! Bạn có thể bấm &quot;Hoàn thành bài test&quot; để xem kết quả.
                  </Typography>
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}
