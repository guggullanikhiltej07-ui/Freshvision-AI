import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { NewInspectionPage } from './pages/NewInspectionPage.tsx';
import { NutritionPage } from './pages/NutritionPage.tsx';
import { ReportsPage } from './pages/ReportsPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';

function ProtectedWorkspace({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedWorkspace>
                  <DashboardPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/inspect"
              element={
                <ProtectedWorkspace>
                  <NewInspectionPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/nutrition"
              element={
                <ProtectedWorkspace>
                  <NutritionPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedWorkspace>
                  <HistoryPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedWorkspace>
                  <AnalyticsPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedWorkspace>
                  <ReportsPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedWorkspace>
                  <SettingsPage />
                </ProtectedWorkspace>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
