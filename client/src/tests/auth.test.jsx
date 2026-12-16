import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../App';
import api, { TOKEN_STORAGE_KEY } from '../services/api';

vi.mock('../services/api', async () => {
  const actual = await vi.importActual('../services/api');
  return {
    ...actual,
    default: {
      get: vi.fn(),
      post: vi.fn(),
      interceptors: { request: { use: vi.fn() } },
    },
  };
});

const renderAt = (initialPath = '/dashboard') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );

const sampleUser = {
  _id: 'u1',
  name: 'Aarav Sharma',
  studentId: 'CS2024001',
  email: 'aarav@college.edu',
  phone: '9876543210',
};

describe('Phase 2.5 – Frontend Authentication', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url === '/rides') return Promise.resolve({ data: { rides: [] } });
      return Promise.resolve({ data: {} });
    });
  });

  it('redirects unauthenticated user from /dashboard to /login', async () => {
    renderAt('/dashboard');
    expect(await screen.findByText(/sign in to autopool/i)).toBeInTheDocument();
  });

  it('shows validation errors on empty login submit', async () => {
    renderAt('/login');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/college email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('shows API error message on invalid credentials', async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { message: 'Invalid email or password' } },
    });

    renderAt('/login');
    fireEvent.change(screen.getByLabelText(/college email/i), {
      target: { value: 'aarav@college.edu' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'wrongpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('logs in, stores JWT, redirects to /dashboard, and logs out cleanly', async () => {
    api.post.mockResolvedValueOnce({
      data: { token: 'jwt-token-123', user: sampleUser },
    });

    renderAt('/login');
    fireEvent.change(screen.getByLabelText(/college email/i), {
      target: { value: 'aarav@college.edu' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'Password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /available rides/i })).toBeInTheDocument();
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt-token-123');

    fireEvent.click(screen.getByRole('button', { name: /logout/i }));
    expect(await screen.findByText(/sign in to autopool/i)).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('validates password mismatch and registers new student', async () => {
    renderAt('/register');

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Aarav Sharma' } });
    fireEvent.change(screen.getByLabelText(/student id/i), { target: { value: 'CS2024001' } });
    fireEvent.change(screen.getByLabelText(/college email/i), { target: { value: 'aarav@college.edu' } });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password123' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Mismatch123' } });
    fireEvent.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();

    api.post.mockResolvedValueOnce({
      data: { token: 'reg-jwt-456', user: sampleUser },
    });

    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: /register/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /available rides/i })).toBeInTheDocument();
    });
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('reg-jwt-456');
  });

  it('restores session from stored token and redirects /login to /dashboard', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'existing-jwt');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: sampleUser } });
      if (url === '/rides') return Promise.resolve({ data: { rides: [] } });
      return Promise.resolve({ data: {} });
    });

    renderAt('/login');

    expect(await screen.findByRole('heading', { name: /available rides/i })).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/auth/me');
  });
});
