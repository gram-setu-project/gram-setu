
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  FileText,
  Bell,
  Landmark,
  CalendarDays,
  ArrowRight,
  LogOut,
  Vote,
  Briefcase,
  Building2,
  Megaphone,
  Calendar,
  RefreshCw,
} from "lucide-react";

import Navbar from "../components/Navbar.";
import { supabase } from "../lib/supabase";
import "./CitizenUI.css";

type Profile = {
  full_name: string;
  email: string;
  role: string;
  village: string | null;
  phone: string | null;
};

type Counts = {
  complaints: number;
  votes: number;
  notifications: number;
};

const modules = [
  {
    title: "My Complaints",
    description: "Submit and track your village issues.",
    icon: FileText,
    path: "/complaints",
  },
  {
    title: "Announcements",
    description: "Read important notices and updates.",
    icon: Megaphone,
    path: "/announcements",
  },
  {
    title: "Village Services",
    description: "Explore government and village services.",
    icon: Landmark,
    path: "/services",
  },
  {
    title: "Village Polls",
    description: "Participate in community decisions.",
    icon: Vote,
    path: "/polls",
  },
  {
    title: "Village Events",
    description: "Discover upcoming community events.",
    icon: CalendarDays,
    path: "/events",
  },
  {
    title: "Job Opportunities",
    description: "Find available employment opportunities.",
    icon: Briefcase,
    path: "/jobs",
  },
  {
    title: "Village Calendar",
    description: "View important dates and meetings.",
    icon: Calendar,
    path: "/calendar",
  },
  {
    title: "Village Information",
    description: "Know your village and Gram Panchayat.",
    icon: Building2,
    path: "/village-info",
  },
  {
    title: "Notifications",
    description: "Check your personal updates.",
    icon: Bell,
    path: "/notifications",
  },
];

export default function Dashboard() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statsError, setStatsError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");
      setStatsError("");
      setCounts(null);

      try {
        const { data: auth, error: authError } =
          await supabase.auth.getUser();

        if (!active) return;

        if (!auth.user) {
          navigate("/login", { replace: true });
          return;
        }

        if (authError) throw authError;

        const userId = auth.user.id;

        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("full_name,email,role,village,phone")
          .eq("id", userId)
          .single();

        if (!active) return;

        if (profileError) throw profileError;

        if (data.role === "admin") {
          navigate("/admin", { replace: true });
          return;
        }

        setProfile(data);

        const results = await Promise.all([
          supabase
            .from("complaints")
            .select("id", { count: "exact", head: true })
            .eq("citizen_id", userId),

          supabase
            .from("votes")
            .select("id", { count: "exact", head: true })
            .eq("citizen_id", userId),

          supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("is_read", false),
        ]);

        if (!active) return;

        const failed = results.find((result) => result.error);

        if (failed) {
          setStatsError(
            failed.error?.message || "Unable to load statistics."
          );
        } else {
          setCounts({
            complaints: results[0].count ?? 0,
            votes: results[1].count ?? 0,
            notifications: results[2].count ?? 0,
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

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [navigate, refresh]);

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      return;
    }

    navigate("/login", { replace: true });
  }

  const statistics = [
    {
      title: "My Complaints",
      value: counts?.complaints,
      icon: FileText,
      path: "/complaints",
      color: "orange",
    },
    {
      title: "Polls Voted",
      value: counts?.votes,
      icon: Vote,
      path: "/polls",
      color: "green",
    },
    {
      title: "Unread Notifications",
      value: counts?.notifications,
      icon: Bell,
      path: "/notifications",
      color: "blue",
    },
  ];

  return (
    <>
      <Navbar />

      <main className="citizen-dashboard">
        <div className="cd-heading">
          <div>
            <span className="eyebrow">CITIZEN PORTAL</span>
            <h1>Citizen Dashboard</h1>
            <p>Manage your village activities in one place.</p>
          </div>

          <button
            className="cd-secondary"
            disabled={loading}
            onClick={() => setRefresh((value) => value + 1)}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {loading && <p role="status">Loading dashboard...</p>}

        {error && (
          <div className="cd-error" role="alert">
            {error}
          </div>
        )}

        {!loading && profile && (
          <>
            <section className="cd-welcome">
              <div>
                <span className="cd-welcome-label">
                  YOUR DIGITAL VILLAGE
                </span>

                <h2>
                  Welcome back, {profile.full_name || "Citizen"}!
                </h2>

                <p>
                  Stay connected with your village and access
                  essential services.
                </p>

                <span className="cd-date">
                  <CalendarDays size={17} />
                  {new Date().toLocaleDateString("en-IN", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>

              <Landmark className="cd-welcome-art" size={125} />
            </section>

            {statsError && (
              <p className="cd-error" role="alert">{statsError}</p>
            )}

            <section className="cd-stat-grid">
              {statistics.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    className="cd-stat-card"
                    key={item.title}
                    to={item.path}
                  >
                    <div className="cd-card-top">
                      <span className={`cd-icon ${item.color}`}>
                        <Icon size={23} />
                      </span>
                      <ArrowRight size={18} />
                    </div>

                    <p>{item.title}</p>
                    <strong>{item.value ?? "—"}</strong>
                  </Link>
                );
              })}
            </section>

            <section className="cd-section">
              <h2>Quick Access</h2>
              <p>Everything you need from your village portal.</p>

              <div className="cd-module-grid">
                {modules.map((item) => {
                  const Icon = item.icon;

                  return (
                    <Link
                      className="cd-module-card"
                      to={item.path}
                      key={item.title}
                    >
                      <span className="cd-icon green">
                        <Icon size={24} />
                      </span>

                      <h3>{item.title}</h3>
                      <p>{item.description}</p>

                      <span className="cd-module-link">
                        Explore <ArrowRight size={16} />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>

            <section className="cd-profile">
              <div className="cd-heading">
                <h2>My Profile</h2>

                <button className="cd-secondary" onClick={logout}>
                  <LogOut size={17} />
                  Logout
                </button>
              </div>

              <div className="cd-profile-body">
                <div className="cd-avatar">
                  <UserRound size={35} />
                </div>

                <div className="cd-profile-grid">
                  <div>
                    <small>Full Name</small>
                    <strong>{profile.full_name}</strong>
                  </div>
                  <div>
                    <small>Email Address</small>
                    <strong>{profile.email}</strong>
                  </div>
                  <div>
                    <small>Village</small>
                    <strong>{profile.village || "Not provided"}</strong>
                  </div>
                  <div>
                    <small>Phone Number</small>
                    <strong>{profile.phone || "Not provided"}</strong>
                  </div>
                  <div>
                    <small>Account Type</small>
                    <strong>Citizen</strong>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
