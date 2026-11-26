import { Suspense } from 'react';
import { Container, Box, CircularProgress } from '@mui/material';
import { LoginPage } from '@/features/auth/pages/LoginPage';

export default function Login() {
  return (
    <Suspense
      fallback={
        <Container maxWidth="sm" sx={{ py: 8 }}>
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        </Container>
      }
    >
      <LoginPage />
    </Suspense>
  );
}
