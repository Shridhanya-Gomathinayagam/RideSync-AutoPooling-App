import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

const sampleNotifications = [
  {
    _id: 'n1',
    type: 'REQUEST_CREATED',
    message: 'Priya Nair requested to join your ride (Main Gate → Metro).',
    rideId: 'ride1',
    isRead: false,
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'n2',
    type: 'REQUEST_ACCEPTED',
    message: 'Your request to join Campus → Station was accepted.',
    rideId: 'ride2',
    isRead: true,
    createdAt: new Date().toISOString(),
  },
];

const renderBell = () =>
  render(
    <MemoryRouter>
      <NotificationBell />
    </MemoryRouter>
  );

describe('Phase 5 – Frontend NotificationBell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays unread badge, opens panel, and marks single notification as read', async () => {
    api.get.mockResolvedValue({
      data: { notifications: sampleNotifications, unreadCount: 1 },
    });
    api.patch.mockResolvedValueOnce({
      data: { notification: { ...sampleNotifications[0], isRead: true }, unreadCount: 0 },
    });

    renderBell();

    expect(await screen.findByLabelText('1 unread notifications')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /notifications/i }));
    expect(
      await screen.findByText(/priya nair requested to join your ride/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /mark as read/i }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/notifications/n1/read');
      expect(screen.queryByLabelText(/unread notifications/i)).not.toBeInTheDocument();
    });
  });

  it('marks all notifications as read', async () => {
    api.get.mockResolvedValue({
      data: {
        notifications: [sampleNotifications[0]],
        unreadCount: 1,
      },
    });
    api.patch.mockResolvedValueOnce({
      data: { message: 'All notifications marked as read', unreadCount: 0 },
    });

    renderBell();
    expect(await screen.findByLabelText('1 unread notifications')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /notifications/i }));
    fireEvent.click(await screen.findByRole('button', { name: /mark all read/i }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/notifications/read-all');
      expect(screen.queryByLabelText(/unread notifications/i)).not.toBeInTheDocument();
    });
  });

  it('shows empty state when there are no notifications', async () => {
    api.get.mockResolvedValue({
      data: { notifications: [], unreadCount: 0 },
    });

    renderBell();
    fireEvent.click(screen.getByRole('button', { name: /notifications/i }));

    expect(await screen.findByText(/you're all caught up/i)).toBeInTheDocument();
  });
});
