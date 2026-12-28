import { useEffect, useState } from 'react';
import { useAuth } from './contexts/AuthContext';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Inventory } from './pages/Inventory';
import { Clients } from './pages/Clients';
import { Vendors } from './pages/Vendors';
import { CustomerPOs } from './pages/CustomerPOs';
import { VendorPOs } from './pages/VendorPOs';
import { VendorPOPrint } from './pages/VendorPOPrint';
import { Payments } from './pages/Payments';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppRoute, readRoute, routePath } from './lib/navigation';

function App() {
  const { user } = useAuth();
  const [showRegister, setShowRegister] = useState(false);
  const [route, setRoute] = useState<AppRoute>(readRoute);
  const currentPage = route.page;

  useEffect(() => {
    const onPopState = () => setRoute(readRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (page: string, poId: string | null = null, create = false) => {
    const path = routePath(page, poId);
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
    setRoute({ page, poId, create });
  };

  if (!user) {
    return (
      <ProtectedRoute>
        {showRegister ? (
          <Register onToggle={() => setShowRegister(false)} />
        ) : (
          <Login onToggle={() => setShowRegister(true)} />
        )}
      </ProtectedRoute>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onQuickAction={(page) => navigate(page, null, true)} />;
      case 'inventory':
        return <Inventory initialCreate={route.create} />;
      case 'clients':
        return <Clients initialCreate={route.create} />;
      case 'vendors':
        return <Vendors initialCreate={route.create} />;
      case 'customer-pos':
        return <CustomerPOs />;
      case 'vendor-pos':
        return <VendorPOs onPrint={(id) => navigate('vendor-pos-print', id)} />;
      case 'vendor-pos-print':
        return <VendorPOPrint id={route.poId} onBack={() => navigate('vendor-pos')} />;
      case 'payments':
        return <Payments />;
      default:
        return <Dashboard onQuickAction={(page) => navigate(page, null, true)} />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={(page) => navigate(page)}>
      {renderPage()}
    </Layout>
  );
}

export default App;
