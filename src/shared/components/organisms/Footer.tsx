'use client';

import React from 'react';
import NextLink from 'next/link';
import { Box, Container, Grid, Typography, Link, IconButton } from '@mui/material';
import FacebookIcon from '@mui/icons-material/Facebook';
import TwitterIcon from '@mui/icons-material/Twitter';
import InstagramIcon from '@mui/icons-material/Instagram';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import { ROUTES } from '@/shared/constants';

export const Footer: React.FC = () => {
  return (
    <Box
      component="footer"
      sx={{
        bgcolor: 'primary.main',
        color: 'white',
        py: 5,
        mt: 'auto',
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid item xs={12} sm={4}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              MBTI Career Test
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.9, lineHeight: 1.7 }}>
              Khám phá tính cách của bạn thông qua bài kiểm tra MBTI chuẩn xác.
              Tìm hiểu 16 nhóm tính cách và định hướng con đường nghề nghiệp phù hợp.
            </Typography>
          </Grid>

          <Grid item xs={12} sm={4}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Liên kết nhanh
            </Typography>
            <Link
              component={NextLink}
              href={ROUTES.HOME}
              color="inherit"
              display="block"
              sx={{ mb: 1, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              Trang chủ
            </Link>
            <Link
              component={NextLink}
              href={ROUTES.TEST}
              color="inherit"
              display="block"
              sx={{ mb: 1, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              Làm bài kiểm tra
            </Link>
            <Link
              component={NextLink}
              href={ROUTES.PERSONALITY_TYPES}
              color="inherit"
              display="block"
              sx={{ mb: 1, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              Các loại tính cách
            </Link>
            <Link
              component={NextLink}
              href={ROUTES.CAREERS}
              color="inherit"
              display="block"
              sx={{ mb: 1, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              Danh sách nghề nghiệp
            </Link>
            <Link
              component={NextLink}
              href={ROUTES.ABOUT}
              color="inherit"
              display="block"
              sx={{ textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              Giới thiệu MBTI
            </Link>
          </Grid>

          <Grid item xs={12} sm={4}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Kết nối với chúng tôi
            </Typography>
            <Box sx={{ mb: 2 }}>
              <IconButton
                component="a"
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
                aria-label="Facebook"
              >
                <FacebookIcon />
              </IconButton>
              <IconButton
                component="a"
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
                aria-label="Twitter"
              >
                <TwitterIcon />
              </IconButton>
              <IconButton
                component="a"
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
                aria-label="Instagram"
              >
                <InstagramIcon />
              </IconButton>
              <IconButton
                component="a"
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
                aria-label="LinkedIn"
              >
                <LinkedInIcon />
              </IconButton>
            </Box>
            <Typography variant="body2">
              Email: contact@mbticareer.vn
            </Typography>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default Footer;
