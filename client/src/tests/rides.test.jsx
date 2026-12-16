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

const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

const sampleRide = {
  _id: 'ride123456',
  createdBy: { _id: 'u1', name: 'Aarav Sharma', studentId: 'CS2024001' },
  pickupLocation: 'Main Campus Gate',
  dropLocation: 'Central Railway Station',
  departureAt: futureDate,
  autoName: 'Ramesh Auto',
  autoPhone: '9123456780',
  totalSeats: 3,
  seatsBooked: 1,
  availableSeats: 2,
  totalFare: 150,
  farePerPerson: 150,
  status: 'OPEN',
  notes: 'Near clock tower',
};

const renderAuthenticated = (initialPath) => {
  localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-jwt');
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
};

describe('Phase 3 – Frontend Core Ride Pages', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('loads available rides on Dashboard and filters via search', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: creatorUser } });
      if (url === '/rides') return Promise.resolve({ data: { rides: [sampleRide] } });
      return Promise.resolve({ data: {} });
    });

    renderAuthenticated('/dashboard');

    expect(await screen.findByText('Main Campus Gate')).toBeInTheDocument();
    expect(screen.getByText('Central Railway Station')).toBeInTheDocument();

    api.get.mockResolvedValueOnce({ data: { rides: [] } });
    fireEvent.change(screen.getByLabelText(/search pickup/i), {
      target: { value: 'South Gate' },
    });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));

    expect(await screen.findByText(/no upcoming rides match your filters/i)).toBeInTheDocument();
  });

  it('validates and submits Create Ride form', async () => {
    api.get.mockResolvedValueOnce({ data: { user: creatorUser } });

    renderAuthenticated('/rides/new');
    expect(await screen.findByText(/create a new ride/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /publish ride/i }));
    expect(await screen.findByText(/pickup location is required/i)).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();

    const future = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}`;
    const timeStr = `${pad(future.getHours())}:${pad(future.getMinutes())}`;

    fireEvent.change(screen.getByLabelText(/main pickup location/i), {
      target: { value: 'Main Campus Gate' },
    });
    fireEvent.change(screen.getByLabelText(/main destination/i), {
      target: { value: 'Central Railway Station' },
    });
    fireEvent.change(screen.getByLabelText(/travel date/i), { target: { value: dateStr } });
    fireEvent.change(screen.getByLabelText(/departure time/i), { target: { value: timeStr } });
    fireEvent.change(screen.getByLabelText(/auto \/ driver name/i), {
      target: { value: 'Ramesh Auto' },
    });
    fireEvent.change(screen.getByLabelText(/auto \/ driver phone/i), {
      target: { value: '9123456780' },
    });
    fireEvent.change(screen.getByLabelText(/estimated total fare/i), { target: { value: '150' } });

    api.post.mockResolvedValueOnce({ data: { ride: sampleRide } });
    api.get.mockResolvedValueOnce({ data: { ride: sampleRide } });

    fireEvent.click(screen.getByRole('button', { name: /publish ride/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/rides',
        expect.objectContaining({
          pickupLocation: 'Main Campus Gate',
          dropLocation: 'Central Railway Station',
          totalSeats: 3,
          totalFare: 150,
        })
      );
    });
  });

  it('displays Ride Details and allows creator to cancel ride', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: creatorUser } });
      if (url === `/rides/${sampleRide._id}`) {
        return Promise.resolve({ data: { ride: sampleRide } });
      }
      return Promise.resolve({ data: {} });
    });
    api.patch.mockResolvedValueOnce({
      data: { ride: { ...sampleRide, status: 'CANCELLED' } },
    });

    renderAuthenticated(`/rides/${sampleRide._id}`);

    expect(await screen.findByText(/near clock tower/i)).toBeInTheDocument();
    const cancelBtn = screen.getByRole('button', { name: /cancel ride/i });
    fireEvent.click(cancelBtn);

    expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledWith(`/rides/${sampleRide._id}/cancel`);
  });

  it('switches tabs on My Rides between active and cancelled rides', async () => {
    const cancelledRide = { ...sampleRide, _id: 'ride999', status: 'CANCELLED' };
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: creatorUser } });
      if (url === '/rides/my') {
        return Promise.resolve({ data: { rides: [sampleRide, cancelledRide] } });
      }
      return Promise.resolve({ data: {} });
    });

    renderAuthenticated('/my-rides');

    expect(await screen.findByText(/created & upcoming \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/past & cancelled \(1\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /past & cancelled \(1\)/i }));
    expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
  });
});
