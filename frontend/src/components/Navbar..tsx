
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserRound, LogOut } from "lucide-react";
import { supabase } from "../lib/supabase";

type CurrentUser = {
  name: string;
  email: string;
  role: "citizen" | "admin";
};

export default function Navbar() {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function loadUser(userId: string) {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, email, role")
        .eq("id", userId)
        .single();

      if (!active) return;

      if (error || !data) {
        setCurrentUser(null);
        return;
      }

      setCurrentUser({
        name: data.full_name || "User",
        email: data.email || "",
        role: data.role === "admin" ? "admin" : "citizen",
      });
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

      if (active) setCheckingSession(false);
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setProfileOpen(false);

      if (!session) {
        setCurrentUser(null);
        setCheckingSession(false);
        return;
      }

      // Load the profile outside the auth callback.
      setTimeout(() => {
        if (active) {
          void loadUser(session.user.id);
        }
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

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        <span className="brand-icon">ग्रा</span>
        <span>
          <strong>Gram Setu</strong>
          <small>Digital Bridge for Village Governance</small>
        </span>
      </Link>

      <nav className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/announcements">Announcements</Link>
        <Link to="/services">Services</Link>
        <Link to="/complaints">Complaints</Link>
        <Link to="/polls">Polls</Link>
        <Link to="/village-info">Village Info</Link>
        <Link to="/events">Events</Link>
        <Link to="/calendar">Calendar</Link>
        <Link to="/jobs">Jobs</Link>
      </nav>

      {checkingSession ? (
        <span>Loading...</span>
      ) : currentUser ? (
        <div className="profile-menu">
          <button
            type="button"
            className="profile-button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
          >
            <UserRound size={20} />
            <span>{currentUser.name}</span>
          </button>

          {profileOpen && (
            <div className="profile-dropdown">
              <p>{currentUser.email}</p>
              <Link to="/notifications" onClick={() => setProfileOpen(false)}>Notifications</Link>

              <Link
                to={currentUser.role === "admin" ? "/admin" : "/dashboard"}
                onClick={() => setProfileOpen(false)}
              >
                My Dashboard
              </Link>

              <button type="button" onClick={handleLogout}>
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      ) : (
        <Link to="/login" className="primary-button">
          Login / Register
        </Link>
      )}
    </header>
  );
}
