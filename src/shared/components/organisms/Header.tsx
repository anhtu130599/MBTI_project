'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  AppBar,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import PsychologyIcon from '@mui/icons-material/Psychology';
import { useRouter, usePathname } from 'next/navigation';
import { AuthModals } from '@/features/auth/components/AuthModals';
import { UserMenu } from '@/features/user/components/UserMenu';
import { ROUTES } from '@/shared/constants';

interface User {
  username: string;
  firstName?: string;
  lastName?: string;
  email: string;
  role: string;
  avatar?: string;
}

const navItems = [
  { label: 'Giới thiệu', path: ROUTES.ABOUT },
  { label: 'Làm bài kiểm tra', path: ROUTES.TEST },
  { label: 'Các loại tính cách', path: ROUTES.PERSONALITY_TYPES },
  { label: 'Danh sách nghề nghiệp', path: ROUTES.CAREERS },
];

export const Header: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/auth/me', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data) {
          setUser(data.data);
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const handleLogin = () => {
    setMobileDrawerOpen(false);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('returnUrl', window.location.pathname + window.location.search);
    }
    setAuthModalTab('login');
    setAuthModalOpen(true);
  };

  const handleRegister = () => {
    setMobileDrawerOpen(false);
    setAuthModalTab('register');
    setAuthModalOpen(true);
  };

  const handleCloseAuthModal = () => {
    setAuthModalOpen(false);
  };

  const handleLogout = async () => {
    setMobileDrawerOpen(false);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      router.push('/');
    }
  };

  const handleLoginSuccess = async () => {
    await fetchUser(true);
    setAuthModalOpen(false);

    if (typeof window !== 'undefined') {
      const returnUrl = sessionStorage.getItem('returnUrl') || '/';
      sessionStorage.removeItem('returnUrl');
      if (returnUrl !== window.location.pathname + window.location.search) {
        router.push(returnUrl);
      }
    }
  };

  const handleRegisterSuccess = async () => {
    await fetchUser(true);
    setAuthModalOpen(false);
  };

  useEffect(() => {
    fetchUser(false);

    const handleFocus = () => {
      fetchUser(true);
    };
    const handleAuthChanged = () => {
      fetchUser(true);
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('auth-changed', handleAuthChanged);
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('auth-changed', handleAuthChanged);
    };
  }, [fetchUser]);

  const navigateTo = (path: string) => {
    setMobileDrawerOpen(false);
    router.push(path);
  };

  return (
    <>
      <AppBar position="sticky" elevation={1} sx={{ zIndex: (theme) => theme.zIndex.appBar }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
            <Box
              onClick={() => navigateTo('/')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                cursor: 'pointer',
              }}
            >
              <PsychologyIcon />
              <Typography variant="h6" component="div" fontWeight={700} noWrap>
                MBTI Career Test
              </Typography>
            </Box>

            {/* Desktop Navigation */}
            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1 }}>
              {navItems.map((item) => (
                <Button
                  key={item.path}
                  color="inherit"
                  onClick={() => navigateTo(item.path)}
                  sx={{
                    px: 1.5,
                    backgroundColor:
                      pathname === item.path ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                    '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.2)' },
                  }}
                >
                  {item.label}
                </Button>
              ))}

              {!loading &&
                (user ? (
                  <Box sx={{ ml: 1 }}>
                    <UserMenu user={user} onLogout={handleLogout} />
                  </Box>
                ) : (
                  <Box sx={{ display: 'flex', gap: 1, ml: 1 }}>
                    <Button color="inherit" onClick={handleLogin}>
                      Đăng nhập
                    </Button>
                    <Button
                      variant="outlined"
                      color="inherit"
                      onClick={handleRegister}
                      sx={{ borderColor: 'rgba(255,255,255,0.6)' }}
                    >
                      Đăng ký
                    </Button>
                  </Box>
                ))}
            </Box>

            {/* Mobile Hamburger + User Menu */}
            <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1 }}>
              {!loading && user && <UserMenu user={user} onLogout={handleLogout} />}
              <IconButton
                color="inherit"
                aria-label="Mở menu điều hướng"
                edge="end"
                onClick={() => setMobileDrawerOpen(true)}
              >
                <MenuIcon />
              </IconButton>
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer
        anchor="right"
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
      >
        <Box sx={{ width: 270 }} role="presentation">
          <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
            <PsychologyIcon color="primary" />
            <Typography variant="h6" fontWeight={700} color="primary">
              MBTI Career Test
            </Typography>
          </Box>
          <Divider />
          <List>
            <ListItem disablePadding>
              <ListItemButton selected={pathname === '/'} onClick={() => navigateTo('/')}>
                <ListItemText primary="Trang chủ" />
              </ListItemButton>
            </ListItem>
            {navItems.map((item) => (
              <ListItem key={item.path} disablePadding>
                <ListItemButton
                  selected={pathname === item.path}
                  onClick={() => navigateTo(item.path)}
                >
                  <ListItemText primary={item.label} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
          <Divider />
          {!loading && !user && (
            <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Button variant="outlined" fullWidth onClick={handleLogin}>
                Đăng nhập
              </Button>
              <Button variant="contained" fullWidth onClick={handleRegister}>
                Đăng ký
              </Button>
            </Box>
          )}
        </Box>
      </Drawer>

      <AuthModals
        open={authModalOpen}
        onClose={handleCloseAuthModal}
        initialTab={authModalTab}
        onLoginSuccess={handleLoginSuccess}
        onRegisterSuccess={handleRegisterSuccess}
      />
    </>
  );
};

export default Header;
