import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Sidebar from './components/shared/Sidebar';
import LoginView from './components/shared/LoginView';
import DashboardView from './components/shared/DashboardView';

// Serveur Components
import TablesView from './components/serveur/TablesView';
import NewOrderView from './components/serveur/NewOrderView';
import MyOrdersView from './components/serveur/MyOrdersView';

// Barista Components
import DrinksQueueView from './components/barista/DrinksQueueView';

// Cuisinier Components
import KitchenQueueView from './components/cuisinier/KitchenQueueView';

// Caissier Components
import PaymentView from './components/caissier/PaymentView';
import TransactionsView from './components/caissier/TransactionsView';

// SuperAdmin Components
import MonitoringView from './components/superadmin/MonitoringView';
import UsersManagement from './components/superadmin/UsersManagement';
import ReportsView from './components/superadmin/ReportsView';

// مكونات مؤقتة
const ComingSoon = ({ title }) => (
  <div className="p-6" dir="rtl">
    <div className="flex items-center justify-center h-96">
      <div className="text-center">
        <div className="text-6xl mb-4">🚧</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">{title}</h2>
        <p className="text-gray-600">قيد التطوير...</p>
      </div>
    </div>
  </div>
);

const AppContent = () => {
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedTable, setSelectedTable] = useState(null);
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <LoginView />;
  }

  const handleTableSelect = (table) => {
    setSelectedTable(table);
    setActiveView('new-order');
  };

  const handleBackFromOrder = () => {
    setSelectedTable(null);
    setActiveView('tables');
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      
      // Serveur Views
      case 'tables':
        return <TablesView onSelectTable={handleTableSelect} />;
      case 'new-order':
        return <NewOrderView selectedTable={selectedTable} onBack={handleBackFromOrder} />;
      case 'my-orders':
        return <MyOrdersView />;
      
      // Barista Views
      case 'drinks-queue':
        return <DrinksQueueView />;
      
      // Cuisinier Views
      case 'kitchen-queue':
        return <KitchenQueueView />;
      
      // Caissier Views
      case 'payment':
        return <PaymentView />;
      case 'transactions':
        return <TransactionsView />;
      
      // SuperAdmin Views
      case 'monitoring':
        return <MonitoringView />;
      case 'users':
        return <UsersManagement />;
      case 'reports':
        return <ReportsView />;
      
      // Coming Soon
      case 'inventory':
        return <ComingSoon title="المخزون" />;
      case 'employees':
        return <ComingSoon title="الموظفون" />;
      case 'suppliers':
        return <ComingSoon title="الموردون" />;
      
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar activeView={activeView} setActiveView={setActiveView} />
      <main className="flex-1 overflow-y-auto">
        {renderView()}
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AppContent />
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
