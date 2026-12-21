import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AdminAuthProvider } from "./context/Authcontext";
import ProtectedRoute from "./components/Protectedroute";

// Layout
import Layout from "./components/layout";

// Screens
import Login from "./screens/Login";
import Logout from "./screens/Logout";
import Dashboard from "./screens/Dashboard";
import Services from "./screens/Services";

import AdminUserList from "./screens/Adminuserlist";
import ProviderDetails from "./screens/providerdetail";
import RequesterDetails from "./screens/requesterdetail";
import ChangePassword from "./screens/changepasswordui";
import ForgotPassword from "./screens/forgetpassword";

import Pricing from "./screens/pricing";
import PricingRules from "./screens/viewpricing";
import ServiceCrudScreen from "./screens/service_crud";
import Adminconfigscreen from "./screens/adminconfig";
import SupportTicket from "./screens/SupportTicket";
import ViewAccessCode from "./screens/viewAccesscode";
import AccessCodeList from "./screens/visitlist";
import ProviderOnlineOfflineStatus from "./screens/provideronlineoflinestatus";
import ViewMessages from "./screens/viewmessages";
import MessageDetail from "./screens/MessageDetail";
import BookingHistoryScreen from "./screens/adminbookingconfig";
import Cities from "./screens/managecities";
import Questionaries from "./screens/managequestionaries";
import ProviderAcceptingSessionDetail from "./screens/sessiondetails";
import "./index.css";
import BookingsDetailScreen from "./screens/bookingsdetailscreen";
import MilesManageScreen from "./screens/milesmangescreen";
import PaymentReceiptDetails from "./screens/PaymentReceiptDetails";
import PaymentReceipts from "./screens/PaymentReceipts";
import Setregulatedcategories from "./screens/adminset_regulatedcatogries";
import TransportationDistance from "./screens/TransportaionDistance";
import StatusTemplates from "./screens/statustamplates";
import LicenseManagement from "./screens/license";
import CaregiverService from "./screens/CaregiverService";
import CaregiverPayoutReceiptDetails from "./screens/caregiverReceiptdetail";
import Notifications from "./screens/Notification";
import VideoManagement from "./screens/video";

function App() {
  return (
    <AdminAuthProvider>
      <BrowserRouter>
        <ToastContainer position="top-right" autoClose={3000} theme="colored" />
        <Routes>

          {/* PUBLIC */}
          <Route path="/" element={<Login />} />
          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />

          {/* PROTECTED WITH SIDEBAR */}
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/services" element={<Services />} />
            <Route path="/service-crud" element={<ServiceCrudScreen />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/view-pricing" element={<PricingRules />} />

            <Route path="/users" element={<AdminUserList />} />
            <Route path="/provider-details/:id" element={<ProviderDetails />} />
            <Route path="/requester-details/:id" element={<RequesterDetails />}
            />
            <Route path="/admin-config" element={<Adminconfigscreen />} />
            <Route path="/milesmanage" element={<MilesManageScreen />} />
            <Route path="/support-tickets" element={<SupportTicket />} />
            <Route path="/access-codes" element={<AccessCodeList />} />
            <Route path="/access-codes/:id" element={<ViewAccessCode />} />
            <Route path="/provider-status" element={<ProviderOnlineOfflineStatus />} />
            <Route path="/provider-status/:id" element={<ProviderAcceptingSessionDetail />} />
            <Route path="/messages" element={<ViewMessages />} />
            <Route
              path="/messages/:conversationId"
              element={<MessageDetail />}
            />
            <Route path="/booking-history" element={<BookingHistoryScreen />} />
            <Route path="/booking-history/:id" element={<BookingsDetailScreen />} />
            <Route path="/manage-cities" element={<Cities />} />
            <Route path="/questionaries" element={<Questionaries />} />

            <Route
              path="/payment-receipts"
              element={<PaymentReceipts />}
            />
            <Route
              path="/payment-receipts/:id"
              element={<PaymentReceiptDetails />}
            />

              <Route
            path="/caregiver-payout-receipts/:id"
            element={<CaregiverPayoutReceiptDetails />}
          />

            <Route path="/setregulated-categories" element={<Setregulatedcategories />} />
            <Route path="/settransportation-distance" element={<TransportationDistance />} />
            <Route path="/statustemplates" element={<StatusTemplates />} />
            <Route path="/licenses" element={<LicenseManagement />} />
            <Route
              path="/caregiver-services"
              element={<CaregiverService />}
            />

             <Route
            path="/notifications"
            element={<Notifications />}
          />
          <Route
            path="/videomanagement"
            element={<VideoManagement />}
          />

            <Route
              path="/change-password"
              element={<ChangePassword />}
            />

          </Route>

          {/* LOGOUT */}
          <Route path="/logout" element={<Logout />} />

        </Routes>
      </BrowserRouter>
    </AdminAuthProvider>
  );
}

export default App;