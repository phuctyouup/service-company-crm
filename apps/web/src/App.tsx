import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
// Portal pages
import LoginPage from './portal/pages/LoginPage';
import CustomerDashboard from './portal/pages/CustomerDashboard';
import ResetPasswordPage from './portal/pages/ResetPasswordPage';
import BettyChat from './portal/pages/BettyChat';
// Admin pages
import CustomerIntakePage from './admin/pages/CustomerIntakePage';
import CalendarPage from './pages/CalendarPage';
import UploadTool from './admin/pages/UploadTool';
import UploadForm from './portal/components/UploadForm';
import AdminLoginPage from './admin/pages/AdminLoginPage';
import AdminDashboard from './admin/pages/AdminDashboard';
import AdminChecklistPage from './admin/pages/AdminChecklistPage';
import CRMDashboard from './admin/pages/CRMDashboard';
import CustomerDocumentsPage from './pages/CustomerDocumentsPage';
import CustomerSearchPage from './pages/CustomerSearchPage';
// Betty floating button
import BettyFloatingWidget from './portal/components/BettyFloatingWidget';

function App() {
  const isBettyChatWindow = window.location.pathname === '/betty-chat';

  return (
    <BrowserRouter>
      <Routes>
        {/* Customer Portal Routes */}
        <Route path="/portal" element={<LoginPage />} />
        <Route path="/portal/dashboard" element={<CustomerDashboard />} />
        <Route path="/portal/reset-password" element={<ResetPasswordPage />} />
        <Route path="/admin/customers/:customerId/documents" element={<CustomerDocumentsPage />} />
        
        {/* Admin Routes */}
        <Route path="/uploadform" element={<UploadForm />} />
        <Route path="/admin/intake" element={<CustomerIntakePage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/checklists" element={<AdminChecklistPage />} />
        <Route path="/admin/upload" element={<UploadTool />} />
        <Route path="/admin/customers/search" element={<CustomerSearchPage />} />

        <Route path="/admin/crm" element={<CRMDashboard />} />  
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
       
        {/* Betty Chat Popup Window */}
        <Route path="/betty-chat" element={<BettyChat />} />
        
        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/portal" replace />} />
      </Routes>
      
      {/* Betty floating button - shows on all pages except the popup itself */}
      {!isBettyChatWindow && <BettyFloatingWidget />}
    </BrowserRouter>
  );
}

export default App;
