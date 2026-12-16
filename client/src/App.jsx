import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CreateRidePage from './pages/CreateRidePage';
import RideDetailsPage from './pages/RideDetailsPage';
import EditRidePage from './pages/EditRidePage';
import MyRidesPage from './pages/MyRidesPage';
import ManageRequestsPage from './pages/ManageRequestsPage';
import MyRequestsPage from './pages/MyRequestsPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/rides/new" element={<CreateRidePage />} />
        <Route path="/rides/:id" element={<RideDetailsPage />} />
        <Route path="/rides/:id/edit" element={<EditRidePage />} />
        <Route path="/rides/:id/requests" element={<ManageRequestsPage />} />
        <Route path="/my-rides" element={<MyRidesPage />} />
        <Route path="/my-requests" element={<MyRequestsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
