
import { Routes, Route, Navigate } from "react-router-dom";
import { useAdminAuth } from "../context/Authcontext";

// Screens
import Login from "../screens/Login";
import Dashboard from "../screens/Dashboard";
import Services from "../screens/Services";
import Cities from "../screens/managecities";
import Users from "../screens/Adminuserlist";
import ProviderDetails from "../screens/providerdetail";
import RequesterDetails from "../screens/requesterdetail";
import Logout from "../screens/Logout";
import ChangePassword from "../screens/changepasswordui";
import ForgotPassword from "../screens/forgetpassword";
import ServiceCrudScreen from "../screens/service_crud";
import Pricing from "../screens/pricing";
import PricingRules from "../screens/viewpricing";
import Adminconfigscreen from "../screens/adminconfig";
import SupportTicket from "../screens/SupportTicket";
import ViewAccessCode from "../screens/viewAccesscode";
import AccessCodeList from "../screens/visitlist";
import ProviderOnlineOfflineStatus from "../screens/provideronlineoflinestatus";
import ViewMessages from "../screens/viewmessages";
import MessageDetail from "../screens/MessageDetail";
import BookingHistoryScreen from "../screens/adminbookingconfig";
import Questionaries from "../screens/managequestionaries";
import ProviderAcceptingSessionDetail from "../screens/sessiondetails"
import BookingsDetailScreen from "../screens/bookingsdetailscreen";
import MilesManageScreen from "../screens/milesmangescreen";
import PaymentReceipts from "../screens/PaymentReceipts";
import PaymentReceiptDetails from "../screens/PaymentReceiptDetails";
import Setregulatedcategories from "../screens/adminset_regulatedcatogries";
import TransportationDistance from "../screens/TransportaionDistance";
import StatusTemplates from "../screens/statustamplates";
import LicenseManagement from "../screens/license";
import CaregiverService from "../screens/CaregiverService";
import CaregiverPayoutReceiptDetails from "../screens/caregiverReceiptdetail";
import Notifications from "../screens/Notification";
import VideoManagement from "../screens/video";
const AppNavigator = () => {
  const { isLoading, isAuthenticated } = useAdminAuth();

  //  Loader (same as RN)
  if (isLoading) {
    return (
      <div style={{ textAlign: "center", marginTop: "100px" }}>
        <h4>Loading...</h4>
      </div>
    );
  }

  return (
    <Routes>

      {/*  Public */}
      {!isAuthenticated ? (
        <>
          <Route path="/" element={<Login />} />
          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />
          <Route path="*" element={<Navigate to="/" />} />
        </>
      ) : (
        <>
          {/*  Protected */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/services" element={<Services />} />
          <Route path="/service-crud" element={<ServiceCrudScreen />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/view-pricing" element={<PricingRules />} />

          <Route path="/users" element={<Users />} />
          <Route path="/provider-details/:id" element={< ProviderDetails />} />
          <Route path="/requester-details/:id" element={<RequesterDetails />} />
          <Route path="/support-tickets" element={<SupportTicket />} />
          <Route path="/admin-config" element={<Adminconfigscreen />} />
          <Route path="/milesmanage" element={<MilesManageScreen />} />
          <Route path="/access-codes" element={<AccessCodeList />} />
          <Route path="/access-codes/:id" element={< ViewAccessCode />} />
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
          <Route path="/setregulated-categories" element={<Setregulatedcategories />} />
          <Route path="/settransportation-distance" element={<TransportationDistance />} />
          <Route path="/statustemplates" element={<StatusTemplates />} />
          <Route path="/licenses" element={<LicenseManagement />} />
          <Route
            path="/caregiver-services"
            element={<CaregiverService />}
          />
          <Route
            path="/caregiver-payout-receipts/:id"
            element={<CaregiverPayoutReceiptDetails />}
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
          <Route path="/logout" element={<Logout />} />

          {/* default */}
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </>
      )}

    </Routes>
  );
};

export default AppNavigator;