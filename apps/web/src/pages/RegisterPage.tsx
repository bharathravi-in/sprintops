import { zodResolver } from '@hookform/resolvers/zod';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import {
  Alert,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { registerSchema, type RegisterInput } from '@sprintops/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout.js';
import { useAuth } from '../store/AuthContext.js';

export function RegisterPage() {
  const { register: registerTenant } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await registerTenant(values);
      navigate('/');
    } catch {
      setError('Could not create your workspace — the email may already be registered.');
    }
  });

  return (
    <AuthLayout>
      <Typography variant="h4" sx={{ mb: 0.5 }}>
        Create your workspace
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Start managing engineering delivery in minutes.
      </Typography>

      <form onSubmit={onSubmit} noValidate>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Company name"
            fullWidth
            {...register('companyName')}
            error={!!errors.companyName}
            helperText={errors.companyName?.message}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <BusinessOutlinedIcon fontSize="small" color="disabled" />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Your name"
            fullWidth
            {...register('fullName')}
            error={!!errors.fullName}
            helperText={errors.fullName?.message}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonOutlineIcon fontSize="small" color="disabled" />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Work email"
            fullWidth
            autoComplete="email"
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <MailOutlineIcon fontSize="small" color="disabled" />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Password"
            type={showPw ? 'text' : 'password'}
            fullWidth
            autoComplete="new-password"
            {...register('password')}
            error={!!errors.password}
            helperText={errors.password?.message ?? 'At least 10 characters, with upper, lower & a number.'}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon fontSize="small" color="disabled" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPw((s) => !s)} edge="end" size="small">
                    {showPw ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Creating workspace…' : 'Create workspace'}
          </Button>
          <Typography variant="caption" color="text.secondary" textAlign="center">
            By continuing you agree to the Terms of Service and Privacy Policy.
          </Typography>
        </Stack>
      </form>

      <Divider sx={{ my: 2.5 }} />
      <Typography variant="body2" color="text.secondary" textAlign="center">
        Already have an account?{' '}
        <Link component={RouterLink} to="/login" underline="hover" fontWeight={600}>
          Sign in
        </Link>
      </Typography>
    </AuthLayout>
  );
}
