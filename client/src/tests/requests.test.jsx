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

const sampleRide = {
  _id: 'ride123',
  createdBy: { _id: 'u1', name: 'Aarav Sharma', studentId: 'CS2024001' },
  pickupLocation: 'Main Gate',
  dropLocation: 'Railway Station',
  departureAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  autoName: 'Ramesh Auto',
  autoPhone: '9123456780',
  totalSeats: 3,
  seatsBooked: 1,
  availableSeats: 2,
  totalFare: 180,
  farePerPerson: 180,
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

describe('Phase 4 – Frontend Join Requests & Seat Management', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('allows passenger to submit and withdraw a join request on RideDetailsPage', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: passengerUser } });
      if (url === '/rides/ride123') {
        return Promise.resolve({ data: { ride: sampleRide, myRequest: null } });
      }
      return Promise.resolve({ data: {} });
    });

    api.post.mockResolvedValueOnce({
      data: {
        request: {
          _id: 'req1',
          pickupLocation: 'Main Gate',
          dropLocation: 'Railway Station',
          status: 'PENDING',
        },
      },
    });

    renderAt('/rides/ride123');

    expect(await screen.findByText(/request to join this ride/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /submit join request/i }));

    expect(await screen.findByText(/join request pending/i)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/rides/ride123/requests', expect.any(Object));

    api.patch.mockResolvedValueOnce({
      data: { request: { _id: 'req1', status: 'CANCELLED' } },
    });
    fireEvent.click(screen.getByRole('button', { name: /withdraw request/i }));

    expect(await screen.findByText(/pending request withdrawn/i)).toBeInTheDocument();
  });

  it('allows creator to accept and reject incoming requests and updates seats', async () => {
    const incomingRequests = [
      {
        _id: 'req1',
        studentId: { _id: 'u2', name: 'Priya Nair', studentId: 'EC2024002' },
        pickupLocation: 'Library',
        dropLocation: 'Railway Station',
        preferredBoardingAt: sampleRide.departureAt,
        message: 'On time',
        status: 'PENDING',
      },
      {
        _id: 'req2',
        studentId: { _id: 'u3', name: 'Rohan Das', studentId: 'ME2024003' },
        pickupLocation: 'Hostel',
        dropLocation: 'Railway Station',
        preferredBoardingAt: sampleRide.departureAt,
        status: 'PENDING',
      },
    ];

    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: creatorUser } });
      if (url === '/rides/ride123') return Promise.resolve({ data: { ride: sampleRide } });
      if (url === '/rides/ride123/requests') {
        return Promise.resolve({ data: { requests: incomingRequests } });
      }
      return Promise.resolve({ data: {} });
    });

    api.patch.mockResolvedValueOnce({
      data: {
        request: { ...incomingRequests[0], status: 'ACCEPTED' },
        ride: { ...sampleRide, seatsBooked: 2, availableSeats: 1, farePerPerson: 90 },
      },
    });

    renderAt('/rides/ride123/requests');

    expect(await screen.findByText('Priya Nair')).toBeInTheDocument();
    const acceptButtons = screen.getAllByRole('button', { name: /accept/i });
    fireEvent.click(acceptButtons[0]);

    expect(await screen.findByText(/request accepted and seat reserved/i)).toBeInTheDocument();
    expect(screen.getByText(/₹90\/person/i)).toBeInTheDocument();

    api.patch.mockResolvedValueOnce({
      data: { request: { ...incomingRequests[1], status: 'REJECTED' } },
    });
    fireEvent.click(screen.getByRole('button', { name: /reject/i }));
    expect(await screen.findByText('Rejected')).toBeInTheDocument();
  });

  it('displays outgoing requests on MyRequestsPage and allows withdrawal', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: passengerUser } });
      if (url === '/requests/my') {
        return Promise.resolve({
          data: {
            requests: [
              {
                _id: 'req1',
                rideId: sampleRide,
                pickupLocation: 'Library',
                dropLocation: 'Railway Station',
                status: 'PENDING',
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    api.patch.mockResolvedValueOnce({
      data: { request: { _id: 'req1', status: 'CANCELLED' } },
    });

    renderAt('/my-requests');

    expect(await screen.findByText('Pending')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /withdraw/i }));

    await waitFor(() => {
      expect(screen.getByText('Withdrawn')).toBeInTheDocument();
    });
  });
});
