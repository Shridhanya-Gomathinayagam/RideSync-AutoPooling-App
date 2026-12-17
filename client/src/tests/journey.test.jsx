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

const creatorUser = {
  _id: 'u1',
  name: 'Aarav Sharma',
  studentId: 'CS2024001',
  email: 'aarav@college.edu',
  phone: '9876543210',
};

const passengerUser = {
  _id: 'u2',
  name: 'Priya Nair',
  studentId: 'EC2024002',
  email: 'priya@college.edu',
  phone: '9876500001',
};

const baseRide = {
  _id: 'ride123',
  createdBy: { _id: 'u1', name: 'Aarav Sharma', studentId: 'CS2024001' },
  pickupLocation: 'Main Gate',
  dropLocation: 'Railway Station',
  departureAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  autoName: 'Ramesh Auto',
  autoPhone: '9123456780',
  totalSeats: 3,
  seatsBooked: 2,
  availableSeats: 1,
  totalFare: 180,
  farePerPerson: 90,
  status: 'OPEN',
  acceptedPassengers: [
    {
      _id: 'req1',
      student: { _id: 'u2', name: 'Priya Nair', studentId: 'EC2024002' },
      pickupLocation: 'Library',
      dropLocation: 'Railway Station',
      journeyStatus: 'NOT_STARTED',
      completedAt: null,
    },
  ],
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

describe('Individual Passenger Journey Tracking UI', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('transitions accepted passenger from Start Journey -> Confirmation -> Journey Completed on RideDetailsPage', async () => {
    const acceptedReq = {
      _id: 'req1',
      rideId: 'ride123',
      pickupLocation: 'Library',
      dropLocation: 'Railway Station',
      status: 'ACCEPTED',
      journeyStatus: 'NOT_STARTED',
      completedAt: null,
    };

    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: passengerUser } });
      if (url === '/rides/ride123') {
        return Promise.resolve({ data: { ride: baseRide, myRequest: acceptedReq } });
      }
      return Promise.resolve({ data: {} });
    });

    api.patch.mockResolvedValueOnce({
      data: {
        request: { ...acceptedReq, journeyStatus: 'IN_PROGRESS', startedAt: new Date().toISOString() },
      },
    });

    renderAt('/rides/ride123');

    const startBtn = await screen.findByRole('button', { name: /start journey/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/ride-requests/req1/start-journey');
    });

    const reachedBtn = await screen.findByRole('button', {
      name: /i've reached my destination/i,
    });
    expect(screen.queryByRole('button', { name: /start journey/i })).not.toBeInTheDocument();

    fireEvent.click(reachedBtn);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    const completedTime = new Date().toISOString();
    api.patch.mockResolvedValueOnce({
      data: {
        request: { ...acceptedReq, journeyStatus: 'COMPLETED', completedAt: completedTime },
        ride: { ...baseRide, status: 'COMPLETED' },
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /yes, complete journey/i }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/ride-requests/req1/complete-journey');
      expect(screen.getAllByText('Journey Completed').length).toBeGreaterThanOrEqual(1);
    });
    expect(
      screen.queryByRole('button', { name: /i've reached my destination/i })
    ).not.toBeInTheDocument();
  });

  it('shows individual passenger journey statuses to the ride creator', async () => {
    const rideWithTwoPassengers = {
      ...baseRide,
      acceptedPassengers: [
        {
          _id: 'req1',
          student: { _id: 'u2', name: 'Priya Nair', studentId: 'EC2024002' },
          pickupLocation: 'Library',
          dropLocation: 'Railway Station',
          journeyStatus: 'IN_PROGRESS',
          completedAt: null,
        },
        {
          _id: 'req2',
          student: { _id: 'u3', name: 'Rohan Das', studentId: 'ME2024003' },
          pickupLocation: 'Hostel',
          dropLocation: 'Railway Station',
          journeyStatus: 'COMPLETED',
          completedAt: new Date().toISOString(),
        },
      ],
    };

    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: creatorUser } });
      if (url === '/rides/ride123') {
        return Promise.resolve({ data: { ride: rideWithTwoPassengers, myRequest: null } });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt('/rides/ride123');

    expect(await screen.findByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Journey Completed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /start journey/i })).not.toBeInTheDocument();
  });

  it('displays journey controls for accepted requests on MyRequestsPage', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: passengerUser } });
      if (url === '/requests/my') {
        return Promise.resolve({
          data: {
            requests: [
              {
                _id: 'req1',
                rideId: baseRide,
                pickupLocation: 'Library',
                dropLocation: 'Railway Station',
                status: 'ACCEPTED',
                journeyStatus: 'NOT_STARTED',
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt('/my-requests');

    expect(await screen.findByRole('button', { name: /start journey/i })).toBeInTheDocument();
  });
});
