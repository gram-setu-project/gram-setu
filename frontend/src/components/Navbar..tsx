
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  UserRound,
  LogOut,
  Bell,
  ChevronDown,
  LayoutDashboard,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "../pages/CitizenUI.css";

type CurrentUser = {
  name: string;
  email: string;
  role: "citizen" | "admin";
};

const navigation = [
  { title: "Home", path: "/" },
  { title: "Announcements", path: "/announcements" },
  { title: "Services", path: "/services" },
  { title: "Complaints", path: "/complaints" },
  { title: "Polls", path: "/polls" },
  { title: "Village Info", path: "/village-info" },
  { title: "Events", path: "/events" },
  { title: "Calendar", path: "/calendar" },
  { title: "Jobs", path: "/jobs" },
];

export default function Navbar() {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] =
    useState<CurrentUser | null>(null);

  const [profileOpen, setProfileOpen] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function loadUser(userId: string) {
      const currentRequest = ++requestId;

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name,email,role")
        .eq("id", userId)
        .single();

      if (!active || currentRequest !== requestId) return;

      if (error || !data) {
        setCurrentUser(null);
      } else {
        setCurrentUser({
          name: data.full_name || "User",
          email: data.email || "",
          role: data.role === "admin" ? "admin" : "citizen",
        });
      }

      setCheckingSession(false);
    }

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setCurrentUser(null);
        setCheckingSession(false);
        return;
      }

      await loadUser(data.session.user.id);
    }

    void checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      setProfileOpen(false);

      if (!session) {
        requestId++;
        setCurrentUser(null);
        setCheckingSession(false);
        return;
      }

      setTimeout(() => {
        if (active) void loadUser(session.user.id);
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    setCurrentUser(null);
    setProfileOpen(false);
    navigate("/", { replace: true });
  }

  const dashboardPath =
    currentUser?.role === "admin" ? "/admin" : "/dashboard";

  const notificationPath =
    currentUser?.role === "admin"
      ? "/admin/notifications"
      : "/notifications";

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        <span className="brand-icon">ग्रा</span>

        <span>
          <strong>Gram Setu</strong>
          <small>Digital Bridge for Village Governance</small>
        </span>
      </Link>

      <nav className="nav-links" aria-label="Main navigation">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) =>
              isActive ? "active" : ""
            }
          >
            {item.title}
          </NavLink>
        ))}
      </nav>

      {checkingSession ? (
        <span>Loading...</span>
      ) : currentUser ? (
        <div className="cu-nav-actions">
          <Link
            className="cu-notification-link"
            to={notificationPath}
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell size={20} />
          </Link>

          <div className="profile-menu">
            <button
              type="button"
              className="profile-button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
            >
              <UserRound size={19} />
              <span>{currentUser.name}</span>
              <ChevronDown size={15} />
            </button>

            {profileOpen && (
              <div className="profile-dropdown">
                <strong>{currentUser.name}</strong>
                <p>{currentUser.email}</p>

                <Link
                  to={dashboardPath}
                  onClick={() => setProfileOpen(false)}
                >
                  <LayoutDashboard size={17} />
                  My Dashboard
                </Link>

                <Link
                  to={notificationPath}
                  onClick={() => setProfileOpen(false)}
                >
                  <Bell size={17} />
                  Notifications
                </Link>

                <button type="button" onClick={handleLogout}>
                  <LogOut size={17} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <Link to="/login" className="primary-button">
          Login / Register
        </Link>
      )}
    </header>
  );
}
