import AdminPolls from "./pages/admin/AdminPolls";
import AdminServices from "./pages/admin/AdminServices";
import AdminEvents from "./pages/admin/AdminEvents";
import AdminJobs from "./pages/admin/AdminJobs";
import AdminVillageInfo from "./pages/admin/AdminVillageInfo";
import AdminCitizens from "./pages/admin/AdminCitizens";
import AdminNotifications from "./pages/admin/AdminNotifications";
import Calendar from "./pages/Calendar";
import Notifications from "./pages/Notifications";
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Citizen pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Announcements from "./pages/Announcements";
import Complaints from "./pages/Complaints";
import Polls from "./pages/Polls";
import VillageInfo from "./pages/VillageInfo";
import Services from "./pages/Services";
import Events from "./pages/Events";
import Jobs from "./pages/Jobs";

// Admin layout and dashboard
import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminComplaints from "./pages/admin/AdminComplaints";
import AdminAnnouncements from "./pages/admin/AdminAnnouncements";

import "./App.css";
import "./pages/CitizenUI.css";

function ModulePlaceholder({ title }: { title: string }) {
  return (
    <section className="module-page">
      <h1>{title}</h1>
      <p>
        This Gram Setu module will be implemented in the next stage.
      </p>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* =========================
            PUBLIC AND CITIZEN PAGES
        ========================= */}

        <Route path="/" element={<Home />} />

        <Route path="/announcements" element={<Announcements />} />

        <Route path="/complaints" element={<Complaints />} />

        <Route path="/polls" element={<Polls />} />

        <Route path="/village-info" element={<VillageInfo />} />

        <Route path="/services" element={<Services />} />

        <Route path="/events" element={<Events />} />

        <Route path="/jobs" element={<Jobs />} />


        {/* =========================
            AUTHENTICATION
        ========================= */}

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />


        {/* =========================
            CITIZEN DASHBOARD
        ========================= */}

        <Route path="/notifications" element={<Notifications />} />
        <Route path="/dashboard" element={<Dashboard />} />


        {/* =========================
            PROTECTED ADMIN PORTAL
        ========================= */}

        <Route path="/admin" element={<AdminLayout />}>

          {/* Admin Dashboard */}
          <Route index element={<AdminDashboard />} />

          {/* Admin Complaints */}
         <Route
  path="complaints"
  element={<AdminComplaints />}
/>

          {/* Admin Announcements */}
          <Route
  path="announcements"
  element={<AdminAnnouncements />}
/>

          {/* Admin Polls */}
          <Route
            path="polls"
            element={
              <AdminPolls />
            }
          />

          {/* Admin Services */}
          <Route
            path="services"
            element={
              <AdminServices />
            }
          />

          {/* Admin Events */}
          <Route
            path="events"
            element={
              <AdminEvents />
            }
          />

          {/* Admin Jobs */}
          <Route
            path="jobs"
            element={
              <AdminJobs />
            }
          />

          {/* Admin Village Information */}
          <Route
            path="village-info"
            element={
              <AdminVillageInfo />
            }
          />

          {/* Admin Citizens */}
          <Route
            path="citizens"
            element={
              <AdminCitizens />
            }
          />

          <Route path="notifications" element={<AdminNotifications />} />
          {/* Unknown admin routes */}
          <Route
            path="*"
            element={
              <ModulePlaceholder title="Admin Page Not Found" />
            }
          />

        </Route>


        {/* =========================
            FUTURE MODULES
        ========================= */}

        <Route
          path="/calendar"
          element={
            <Calendar />
          }
        />

        <Route
          path="/chatbot"
          element={
            <ModulePlaceholder title="AI Chatbot" />
          }
        />

        <Route
          path="/plant-disease"
          element={
            <ModulePlaceholder title="Plant Disease Detection" />
          }
        />


        {/* =========================
            UNKNOWN ROUTES
        ========================= */}

        <Route
          path="*"
          element={
            <ModulePlaceholder title="Page Not Found" />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}