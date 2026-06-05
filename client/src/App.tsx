import React, { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate
} from 'react-router-dom';
import { ConfigProvider, Spin } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { authStore } from '@/stores/authStore';
import Login from '@/pages/Login';
import Spaces from '@/pages/Spaces';
import DocumentEditor from '@/pages/DocumentEditor';
import Members from '@/pages/Members';
import SearchResults from '@/pages/SearchResults';
import ErrorBoundary from '@/components/ErrorBoundary';
import 'antd/dist/reset.css';

const RequireAuth: React.FC<{ children: React.ReactNode }> = observer(({ children }) => {
  const location = useLocation();
  const [loading, setLoading] = React.useState(true);

  useEffect(() => {
    const init = async () => {
      if (authStore.token && !authStore.user) {
        await authStore.fetchMe();
      }
      setLoading(false);
    };
    init();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!authStore.isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
});

const RedirectIfAuthenticated: React.FC<{ children: React.ReactNode }> = observer(({ children }) => {
  const location = useLocation();

  if (authStore.isAuthenticated) {
    const from = (location.state as any)?.from || '/';
    return <Navigate to={from} replace />;
  }

  return <>{children}</>;
});

const AppContent: React.FC = () => {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <RedirectIfAuthenticated>
            <Login />
          </RedirectIfAuthenticated>
        }
      />
      <Route
        path="/"
        element={
          <RequireAuth>
            <Spaces />
          </RequireAuth>
        }
      />
      <Route
        path="/spaces/:spaceId"
        element={
          <RequireAuth>
            <DocumentEditor />
          </RequireAuth>
        }
      />
      <Route
        path="/spaces/:spaceId/:docId"
        element={
          <RequireAuth>
            <DocumentEditor />
          </RequireAuth>
        }
      />
      <Route
        path="/spaces/:spaceId/members"
        element={
          <RequireAuth>
            <Members />
          </RequireAuth>
        }
      />
      <Route
        path="/search"
        element={
          <RequireAuth>
            <SearchResults />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <ConfigProvider locale={zhCN}>
      <ErrorBoundary>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </ErrorBoundary>
    </ConfigProvider>
  );
};

export default App;
