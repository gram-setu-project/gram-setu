import { Stats } from "./Governance";

import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  UserRound,
  FileText,
  Bell,
  Landmark,
  CalendarDays,
  ArrowRight,
  LogOut,
} from "lucide-react";
import Navbar from "../components/Navbar.";
import { supabase } from "../lib/supabase";

type User = {
  name: string;
  email: string;
};

const dashboardLinks = [
  {
    title: "My Complaints",
    description: "Submit and track local issues.",
    icon: FileText,
    path: "/complaints",
  },
  {
    title: "Announcements",
    description: "Read village notices and updates.",
    icon: Bell,
    path: "/announcements",
  },
  {
    title: "Village Services",
    description: "Explore available public services.",
    icon: Landmark,
    path: "/services",
  },
  {
    title: "Events & Calendar",
    description: "Stay updated on community events.",
    icon: CalendarDays,
    path: "/calendar",
  },
];

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        // Get the currently authenticated Supabase user
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {
          navigate("/login", { replace: true });
          return;
        }

        // Fetch the user's profile from Supabase
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("full_name, email, role")
          .eq("id", authData.user.id)
          .single();

        if (profileError) throw profileError;

        if (!profile) {
          throw new Error("User profile not found.");
        }

        // Admins should use the admin dashboard
        if (profile.role === "admin") {
          navigate("/admin", { replace: true });
          return;
        }

        if (active) {
          setUser({
            name: profile.full_name || "Citizen",
            email: profile.email || authData.user.email || "",
          });
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your dashboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUser();

    return () => {
      active = false;
    };
  }, [navigate]);

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      return;
    }

    navigate("/login", { replace: true });
  }

  if (loading) {
    return <main className="dashboard-page">Loading your dashboard...</main>;
  }

  if (error) {
    return (
      <main className="dashboard-page">
        <p className="auth-error">{error}</p>
        <button onClick={() => navigate("/login")}>
          Back to Login
        </button>
      </main>
    );
  }

  if (!user) return null;

  return (
    <>
      <Navbar />
      <Stats />

      <main className="dashboard-page">
        <section className="dashboard-welcome">
          <div className="dashboard-avatar">
            <UserRound size={28} />
          </div>

          <div>
            <span className="eyebrow">CITIZEN PORTAL</span>
            <h1>Welcome, {user.name}!</h1>
            <p>
              Access your village services, complaints and community updates.
            </p>
          </div>

          <button className="logout-button" onClick={logout}>
            <LogOut size={17} /> Logout
          </button>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <h2>Your Services</h2>
              <p>Choose a module to continue.</p>
            </div>
          </div>

          <div className="dashboard-grid">
            {dashboardLinks.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  to={item.path}
                  className="dashboard-card"
                  key={item.title}
                >
                  <div className="dashboard-card-icon">
                    <Icon size={23} />
                  </div>

                  <h3>{item.title}</h3>
                  <p>{item.description}</p>

                  <span>
                    Open module <ArrowRight size={16} />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="dashboard-profile">
          <h2>Profile Information</h2>
          <p><strong>Name:</strong> {user.name}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Account type:</strong> Citizen</p>
        </section>
      </main>
    </>
  );
}
