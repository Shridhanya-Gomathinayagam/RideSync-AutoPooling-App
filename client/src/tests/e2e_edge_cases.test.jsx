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
      patch: vi.fn(),
      interceptors: { request: { use: vi.fn() } },
    },
  };
});

const creator = {
  _id: 'u1',
  name: 'Driver One',
  studentId: 'CS202601',
  email: 'driver@college.edu',
  phone: '9800000001',
};

const passenger = {
  _id: 'u2',
  name: 'Passenger Two',
  studentId: 'CS202602',
  email: 'passenger@college.edu',
  phone: '9800000002',
};

const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

const openRide = {
  _id: 'ride1',
  createdBy: { _id: 'u1', name: 'Driver One', studentId: 'CS202601' },
  pickupLocation: 'North Gate',
  dropLocation: 'Metro',
  departureAt: futureDate,
  autoName: 'Green Auto',
  autoPhone: '9111222333',
  totalSeats: 3,
  seatsBooked: 2,
  availableSeats: 1,
  totalFare: 120,
  farePerPerson: 60,
  status: 'OPEN',
  acceptedPassengers: [],
};

const renderAt = (path) => {
  localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-jwt');
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
};

describe('Phase 6 – Frontend E2E & Edge-Case Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('blocks non-creator from EditRidePage and allows creator to update ride', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: passenger } });
      if (url === '/rides/ride1') return Promise.resolve({ data: { ride: openRide } });
      return Promise.resolve({ data: {} });
    });

    renderAt('/rides/ride1/edit');
    expect(
      await screen.findByText(/only the ride creator can edit this ride/i)
    ).toBeInTheDocument();

    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: creator } });
      if (url === '/rides/ride1') return Promise.resolve({ data: { ride: openRide } });
      return Promise.resolve({ data: {} });
    });
    api.patch.mockResolvedValueOnce({ data: { ride: { ...openRide, totalFare: 150 } } });

    renderAt('/rides/ride1/edit');
    const fareInput = await screen.findByLabelText(/estimated total fare/i);
    fireEvent.change(fareInput, { target: { value: '150' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        '/rides/ride1',
        expect.objectContaining({ totalFare: 150 })
      );
    });
  });

  it('hides join form on FULL ride and shows error alert on missing ride', async () => {
    const fullRide = { ...openRide, seatsBooked: 3, availableSeats: 0, status: 'FULL' };
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: passenger } });
      if (url === '/rides/ride1') {
        return Promise.resolve({ data: { ride: fullRide, myRequest: null } });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt('/rides/ride1');
    expect(
      await screen.findByText(/is not accepting new join requests/i)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit join request/i })).not.toBeInTheDocument();

    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: passenger } });
      if (url === '/rides/missing') {
        return Promise.reject({ response: { data: { message: 'Ride not found' } } });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt('/rides/missing');
    expect(await screen.findByRole('alert')).toHaveTextContent('Ride not found');
  });

  it('shows error banner on Dashboard when fetching rides fails', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: passenger } });
      if (url === '/rides') {
        return Promise.reject({ response: { data: { message: 'Network error' } } });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt('/dashboard');
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');
  });

  it('navigates to Manage Requests when clicking unread REQUEST_CREATED notification', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: creator } });
      if (url === '/rides') return Promise.resolve({ data: { rides: [] } });
      if (url === '/rides/ride1') return Promise.resolve({ data: { ride: openRide } });
      if (url === '/rides/ride1/requests') return Promise.resolve({ data: { requests: [] } });
      if (url === '/notifications') {
        return Promise.resolve({
          data: {
            notifications: [
              {
                _id: 'n1',
                type: 'REQUEST_CREATED',
                message: 'Passenger Two requested to join your ride.',
                rideId: 'ride1',
                isRead: false,
                createdAt: futureDate,
              },
            ],
            unreadCount: 1,
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    api.patch.mockResolvedValueOnce({
      data: { notification: { _id: 'n1', isRead: true }, unreadCount: 0 },
    });

    renderAt('/dashboard');

    fireEvent.click(await screen.findByRole('button', { name: /notifications/i }));
    fireEvent.click(await screen.findByText(/passenger two requested to join your ride/i));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/notifications/n1/read');
      expect(screen.getByText(/incoming requests:/i)).toBeInTheDocument();
    });
  });
});
