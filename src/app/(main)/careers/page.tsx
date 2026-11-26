'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Container,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  Chip,
  CircularProgress,
  Alert,
  Grid,
  Button,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

interface Career {
  _id: string;
  title: string;
  description: string;
  industry: string;
  salaryRange: string;
  personalityTypes: string[];
  skills?: string[];
  education?: string;
  salary?: string;
}

const CareersPage = () => {
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const year = new Date().getFullYear();

  useEffect(() => {
    const fetchCareers = async () => {
      try {
        const res = await fetch('/api/careers');
        if (!res.ok) throw new Error('Không thể tải danh sách nghề nghiệp');
        const data = await res.json();
        const mapped = data.map((career: {
          _id: string;
          title: string;
          description: string;
          industry?: string;
          personalityTypes?: string[];
          requiredSkills?: string[];
          educationLevel?: string;
          salaryRange?: {
            min: number;
            max: number;
            currency: string;
          };
        }) => ({
          _id: career._id,
          title: career.title,
          description: career.description,
          industry: career.industry || '',
          personalityTypes: career.personalityTypes || [],
          skills: career.requiredSkills || [],
          education: career.educationLevel,
          salary: career.salaryRange
            ? `${career.salaryRange.min.toLocaleString('vi-VN')} - ${career.salaryRange.max.toLocaleString('vi-VN')} ${career.salaryRange.currency}`
            : undefined,
        }));
        setCareers(mapped);
      } catch {
        setError('Lỗi khi tải danh sách nghề nghiệp');
      } finally {
        setLoading(false);
      }
    };
    fetchCareers();
  }, []);

  const groupedCareers = careers.reduce((acc: Record<string, Career>, career: Career) => {
    if (!acc[career.title]) {
      acc[career.title] = { ...career, personalityTypes: [...career.personalityTypes] };
    } else {
      acc[career.title].personalityTypes = Array.from(
        new Set([...acc[career.title].personalityTypes, ...career.personalityTypes])
      );
    }
    return acc;
  }, {} as Record<string, Career>);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 8 }}>
      <Typography variant="h3" component="h1" gutterBottom align="center" fontWeight={700} sx={{ mb: 5 }}>
        Danh sách nghề nghiệp năm {year}
      </Typography>
      <Grid container spacing={2}>
        {Object.values(groupedCareers).map((career) => (
          <Grid item xs={12} key={career._id}>
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="h6" fontWeight={600}>
                  {career.title}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                {career.description && (
                  <Typography variant="body1" sx={{ mb: 1.5 }}>
                    {career.description}
                  </Typography>
                )}
                {career.salary && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Mức lương tham khảo:</strong> {career.salary}
                  </Typography>
                )}
                {career.skills && career.skills.length > 0 && (
                  <Box sx={{ mb: 1.5 }}>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Kỹ năng cần thiết:</strong>
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                      {career.skills.map((skill) => (
                        <Chip key={skill} label={skill} size="small" color="secondary" variant="outlined" />
                      ))}
                    </Box>
                  </Box>
                )}
                {career.personalityTypes && career.personalityTypes.length > 0 && (
                  <Box sx={{ mb: 1.5 }}>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Phù hợp với các loại tính cách:</strong>
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                      {career.personalityTypes.map((type) => (
                        <Chip key={type} label={type} size="small" color="primary" variant="outlined" />
                      ))}
                    </Box>
                  </Box>
                )}
                {career.education && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    <strong>Yêu cầu học vấn:</strong> {career.education}
                  </Typography>
                )}
                <Button
                  component={Link}
                  href={`/careers/${career._id}`}
                  variant="outlined"
                  size="small"
                  endIcon={<ArrowForwardIcon />}
                >
                  Xem chi tiết nghề nghiệp
                </Button>
              </AccordionDetails>
            </Accordion>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
};

export default CareersPage;
