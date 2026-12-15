/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { RouteLoadingFallback } from './components/ui/RouteLoadingFallback';
import { AuthProvider } from './context/AuthContext';
import { PreferencesProvider } from './context/PreferencesContext';
import { ProfilesProvider } from './context/ProfilesContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilesPage } from './pages/ProfilesPage';
import { MeasurementWorkflowPage } from './pages/MeasurementWorkflowPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Route-level code splitting for heavy & secondary screens
const PatternPreviewPage = lazy(() =>
  import('./pages/PatternPreviewPage').then((m) => ({ default: m.PatternPreviewPage }))
);
const CollaborationPage = lazy(() =>
  import('./pages/CollaborationPage').then((m) => ({ default: m.CollaborationPage }))
);
const ReviewSubmissionPage = lazy(() =>
  import('./pages/ReviewSubmissionPage').then((m) => ({ default: m.ReviewSubmissionPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const SharedPatternPage = lazy(() =>
  import('./pages/SharedPatternPage').then((m) => ({ default: m.SharedPatternPage }))
);

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PreferencesProvider>
          <ProfilesProvider>
            <BrowserRouter>
              <Routes>
                {/* Public read-only QR share route — standalone without app chrome */}
                <Route
                  path="/share/:shareId"
                  element={
                    <Suspense fallback={<RouteLoadingFallback fullScreen />}>
                      <SharedPatternPage />
                    </Suspense>
                  }
                />
                <Route
                  path="*"
                  element={
                    <AppShell>
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <Routes>
                          <Route path="/" element={<DashboardPage />} />
                          <Route path="/profiles" element={<ProfilesPage />} />
                          <Route path="/measure" element={<MeasurementWorkflowPage />} />
                          <Route path="/pattern-preview" element={<PatternPreviewPage />} />
                          <Route path="/collaboration" element={<CollaborationPage />} />
                          <Route path="/review/:submissionId" element={<ReviewSubmissionPage />} />
                          <Route path="/settings" element={<SettingsPage />} />
                          <Route path="*" element={<NotFoundPage />} />
                        </Routes>
                      </Suspense>
                    </AppShell>
                  }
                />
              </Routes>
            </BrowserRouter>
          </ProfilesProvider>
        </PreferencesProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
