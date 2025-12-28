import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Portal pages
import LoginPage from "./portal/pages/LoginPage";
import CustomerDashboard from "./portal/pages/CustomerDashboard";
import ResetPasswordPage from "./portal/pages/ResetPasswordPage";
import BettyChat from "./portal/pages/BettyChat";

// Admin pages
import CustomerIntakePage from "./admin/pages/CustomerIntakePage";
import CalendarPage from "./pages/CalendarPage";
import UploadTool from "./admin/pages/UploadTool";
import UploadForm from "./portal/components/UploadForm";
import CustomerIntakeWizard from "./admin/pages/CustomerIntakeWizard";
import AdminLoginPage from "./admin/pages/AdminLoginPage";
import EstimateDetailPage from "./admin/pages/EstimateDetailPage";
import EstimatesPage from "./admin/pages/EstimatesPage";
import AdminDashboard from "./admin/pages/AdminDashboard";
import TestConversionPage from "./admin/pages/TestConversionPage";
import JobsPage from "./admin/pages/JobsPage";
import AdminChecklistPage from "./admin/pages/AdminChecklistPage";
import JobDetailPage from "./admin/pages/JobDetailPage";
import CRMDashboard from "./admin/pages/CRMDashboard";
import CustomerDocumentsPage from "./pages/CustomerDocumentsPage";
import CustomerSearchPage from "./pages/CustomerSearchPage";

// Betty floating button
import BettyFloatingWidget from "./portal/components/BettyFloatingWidget";

function App() {
  const isBettyChatWindow = window.location.pathname === "/betty-chat";

  return (
    <BrowserRouter>
      {!isBettyChatWindow && <BettyFloatingWidget />}
      <Routes>
        {/* Customer Portal Routes */}
        <Route path="/portal" element={<LoginPage />} />
        <Route path="/portal/dashboard" element={<CustomerDashboard />} />
        <Route path="/portal/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/admin/customers/:customerId/documents"
          element={<CustomerDocumentsPage />}
        />

        {/* Admin Routes */}
        <Route path="/uploadform" element={<UploadForm />} />
        <Route path="/admin/intake" element={<CustomerIntakePage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/wizard" element={<CustomerIntakeWizard />} />
        <Route
          path="/admin/crm/estimatedetails"
          element={<EstimateDetailPage />}
        />
        <Route path="/admin/crm/estimates" element={<EstimatesPage />} />
        <Route path="/admin/test-conversion" element={<TestConversionPage />} />
        <Route path="/admin/checklists" element={<AdminChecklistPage />} />
        <Route path="/admin/crm/jobs/:jobId" element={<JobDetailPage />} />
        <Route path="/admin/crm/jobs" element={<JobsPage />} />
        <Route path="/admin/upload" element={<UploadTool />} />
        <Route
          path="/admin/customers/search"
          element={<CustomerSearchPage />}
        />
        <Route path="/admin/crm" element={<CRMDashboard />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />

        {/* Betty Chat Popup Window */}
        <Route path="/betty-chat" element={<BettyChat />} />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/portal" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
