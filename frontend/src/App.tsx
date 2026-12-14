import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SavedProvider } from "@/context/SavedContext";
import SavedPage from "./pages/SavedPage";
import { AuthProvider, useAuth } from "@/context/AuthContext";

// Public pages
import Index from "./pages/Index";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import PropertiesPage from "./pages/PropertiesPage";
import PropertyDetailPage from "./pages/PropertyDetailPage";
import NotFound from "./pages/NotFound";

// Landlord pages
import type { ReactNode } from "react";
import LandlordVisits from "./pages/landlord/LandlordVisits";
import LandlordDashboard from "./pages/landlord/LandlordDashboard";
import LandlordProperties from "./pages/landlord/LandlordProperties";
import NewPropertyForm from "./pages/landlord/NewPropertyForm";
import LandlordBookings from "./pages/landlord/LandlordBookings";
import LandlordMaintenance from "./pages/landlord/LandlordMaintenance";
import LandlordInvoices from "./pages/landlord/LandlordInvoices";
import LandlordPayments from "./pages/landlord/LandlordPayments";
import AddRoom from "./pages/landlord/AddRoom";

// Tenant pages
import TenantDashboard from "./pages/tenant/TenantDashboard";
import TenantBookings from "./pages/tenant/TenantBookings";
import TenantPayments from "./pages/tenant/TenantPayments";
import TenantMaintenance from "./pages/tenant/TenantMaintenance";
import NewMaintenanceTicket from "./pages/tenant/NewMaintenanceTicket";
import TenantVisits from "./pages/tenant/TenantVisits";

const queryClient = new QueryClient();

const RoleGate = ({role,children}:{role:"tenant"|"landlord";children:ReactNode}) => {
  const {user,isAuthenticated}=useAuth(); const location=useLocation();
  if(!isAuthenticated) return <Navigate to={"/login?returnTo="+encodeURIComponent(location.pathname)} replace/>;
  if(user?.role!==role) return <Navigate to="/" replace/>;
  return <>{children}</>;
};
const AppRoutes = () => (
  <Routes>
    {/* Public */}
    <Route path="/" element={<Index />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/saved" element={<SavedPage />} />
    <Route path="/properties" element={<PropertiesPage />} />
    <Route path="/properties/:id" element={<PropertyDetailPage />} />

    {/* Landlord */}
    <Route path="/landlord/dashboard" element={<RoleGate role="landlord"><LandlordDashboard /></RoleGate>} />
    <Route path="/landlord/properties" element={<RoleGate role="landlord"><LandlordProperties /></RoleGate>} />
    <Route path="/landlord/properties/new" element={<RoleGate role="landlord"><NewPropertyForm /></RoleGate>} />
    <Route path="/landlord/properties/:propertyId/rooms/new" element={<RoleGate role="landlord"><AddRoom /></RoleGate>} />
    <Route path="/landlord/bookings" element={<RoleGate role="landlord"><LandlordBookings /></RoleGate>} />
    <Route path="/landlord/maintenance" element={<RoleGate role="landlord"><LandlordMaintenance /></RoleGate>} />
    <Route path="/landlord/invoices" element={<RoleGate role="landlord"><LandlordInvoices /></RoleGate>} />
    <Route path="/landlord/payments" element={<RoleGate role="landlord"><LandlordPayments /></RoleGate>} />

    <Route path="/landlord/visits" element={<RoleGate role="landlord"><LandlordVisits /></RoleGate>} />
    {/* Tenant */}
    <Route path="/tenant/dashboard" element={<RoleGate role="tenant"><TenantDashboard /></RoleGate>} />
    <Route path="/tenant/bookings" element={<RoleGate role="tenant"><TenantBookings /></RoleGate>} />
    <Route path="/tenant/payments" element={<RoleGate role="tenant"><TenantPayments /></RoleGate>} />
    <Route path="/tenant/maintenance" element={<RoleGate role="tenant"><TenantMaintenance /></RoleGate>} />
    <Route path="/tenant/maintenance/new" element={<RoleGate role="tenant"><NewMaintenanceTicket /></RoleGate>} />
    <Route path="/tenant/visits" element={<RoleGate role="tenant"><TenantVisits /></RoleGate>} />

    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <SavedProvider><AppRoutes /></SavedProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
