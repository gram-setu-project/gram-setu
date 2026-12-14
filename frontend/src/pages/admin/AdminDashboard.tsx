
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  MessageSquare,
  CheckCircle,
  Megaphone,
  Vote,
  Landmark,
  CalendarDays,
  Briefcase,
  MapPin,
  Bell,
  ArrowRight,
  RefreshCw,
  LayoutDashboard,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import "./AdminDashboard.css";

type Complaint = {
  id: string;
  title: string;
  status: string;
  created_at: string;
};

type Announcement = {
  id: string;
  title: string;
  is_published: boolean;
  created_at: string;
};

type VillageEvent = {
  id: string;
  title: string;
  event_date: string;
  location: string | null;
};

const statusColors = [
  { name: "Resolved", color: "#26945b" },
  { name: "In Progress", color: "#eab308" },
  { name: "Submitted", color: "#3b82f6" },
  { name: "Rejected", color: "#dc2626" },
];

const quickActions = [
  { label: "Complaints", icon: MessageSquare, path: "/admin/complaints" },
  { label: "Announcements", icon: Megaphone, path: "/admin/announcements" },
  { label: "Polls", icon: Vote, path: "/admin/polls" },
  { label: "Services", icon: Landmark, path: "/admin/services" },
  { label: "Events", icon: CalendarDays, path: "/admin/events" },
  { label: "Jobs", icon: Briefcase, path: "/admin/jobs" },
  { label: "Village Information", icon: MapPin, path: "/admin/village-info" },
  { label: "Citizens", icon: Users, path: "/admin/citizens" },
  { label: "Notifications", icon: Bell, path: "/admin/notifications" },
];

export default function AdminDashboard() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<VillageEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const { data: auth, error: authError } =
          await supabase.auth.getUser();

        if (authError || !auth.user) {
          throw new Error("Please log in first.");
        }

        const now = new Date().toISOString();

        // Existing Phase 7 statistics
        const tables = [
          "profiles",
          "complaints",
          "announcements",
          "polls",
          "services",
          "events",
          "jobs",
        ];

        const countResults = await Promise.all(
          tables.map(async (table) => {
            let query = supabase
              .from(table)
              .select("id", { count: "exact", head: true });

            if (table === "profiles") {
              query = query.eq("role", "citizen");
            }

            const { count, error } = await query;

            if (error) throw error;

            return [table, count ?? 0] as const;
          })
        );

        // Complaint status counts
        const statusResults = await Promise.all(
          statusColors.map(async ({ name }) => {
            const { count, error } = await supabase
              .from("complaints")
              .select("id", { count: "exact", head: true })
              .eq("status", name);

            if (error) throw error;

            return [name, count ?? 0] as const;
          })
        );

        const [
          activePolls,
          upcomingEvents,
          recentComplaints,
          recentAnnouncements,
          eventList,
        ] = await Promise.all([
          supabase
            .from("polls")
            .select("id", { count: "exact", head: true })
            .eq("is_published", true)
            .lte("start_date", now)
            .or(`end_date.is.null,end_date.gt.${now}`),

          supabase
            .from("events")
            .select("id", { count: "exact", head: true })
            .eq("is_published", true)
            .gte("event_date", now),

          supabase
            .from("complaints")
            .select("id,title,status,created_at")
            .order("created_at", { ascending: false })
            .limit(5),

          supabase
            .from("announcements")
            .select("id,title,is_published,created_at")
            .order("created_at", { ascending: false })
            .limit(4),

          supabase
            .from("events")
            .select("id,title,event_date,location")
            .eq("is_published", true)
            .gte("event_date", now)
            .order("event_date", { ascending: true })
            .limit(4),
        ]);

        for (const result of [
          activePolls,
          upcomingEvents,
          recentComplaints,
          recentAnnouncements,
          eventList,
        ]) {
          if (result.error) throw result.error;
        }

        if (!active) return;

        setCounts({
          ...Object.fromEntries(countResults),
          ...Object.fromEntries(statusResults),
          activePolls: activePolls.count ?? 0,
          upcomingEvents: upcomingEvents.count ?? 0,
        });

        setComplaints(recentComplaints.data ?? []);
        setAnnouncements(recentAnnouncements.data ?? []);
        setEvents(eventList.data ?? []);
      } catch (err) {
        if (active) {
          setError(
            (err as { message?: string })?.message ||
              "Unable to load dashboard."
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
  }, [refreshKey]);

  const totalComplaints = counts.complaints ?? 0;

  const resolutionRate = totalComplaints
    ? Math.round(((counts.Resolved ?? 0) / totalComplaints) * 100)
    : 0;

  // Create the doughnut chart using CSS
  let position = 0;

  const chartSegments = statusColors.map(({ name, color }) => {
    const start = position;

    position += totalComplaints
      ? ((counts[name] ?? 0) / totalComplaints) * 100
      : 0;

    return `${color} ${start}% ${position}%`;
  });

  const chartBackground = totalComplaints
    ? `conic-gradient(${chartSegments.join(", ")}, #e8eee8 ${position}% 100%)`
    : "#e8eee8";

  const stats = [
    {
      label: "Registered Citizens",
      value: counts.profiles,
      icon: Users,
      color: "green",
      path: "/admin/citizens",
    },
    {
      label: "Total Complaints",
      value: counts.complaints,
      icon: MessageSquare,
      color: "orange",
      path: "/admin/complaints",
    },
    {
      label: "Resolved Complaints",
      value: counts.Resolved,
      icon: CheckCircle,
      color: "green",
      path: "/admin/complaints",
    },
    {
      label: "Active Polls",
      value: counts.activePolls,
      icon: Vote,
      color: "blue",
      path: "/admin/polls",
    },
    {
      label: "Village Services",
      value: counts.services,
      icon: Landmark,
      color: "green",
      path: "/admin/services",
    },
    {
      label: "Upcoming Events",
      value: counts.upcomingEvents,
      icon: CalendarDays,
      color: "purple",
      path: "/admin/events",
    },
    {
      label: "Announcements",
      value: counts.announcements,
      icon: Megaphone,
      color: "orange",
      path: "/admin/announcements",
    },
    {
      label: "Job Opportunities",
      value: counts.jobs,
      icon: Briefcase,
      color: "blue",
      path: "/admin/jobs",
    },
  ];

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <section className="gs-admin-dashboard">
      {/* Page heading */}
      <div className="gs-dash-heading">
        <div>
          <span className="gs-dash-eyebrow">
            <LayoutDashboard size={15} />
            OVERVIEW
          </span>
          <h1>Admin Dashboard</h1>
          <p>Manage and monitor your village administration.</p>
        </div>

        <button
          className="gs-dash-refresh"
          disabled={loading}
          onClick={() => setRefreshKey((key) => key + 1)}
        >
          <RefreshCw
            size={17}
            className={loading ? "gs-dash-spin" : ""}
          />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* Welcome banner */}
      <div className="gs-dash-welcome">
        <div>
          <span>GRAM SETU ADMINISTRATION</span>
          <h2>Welcome back, Admin!</h2>
          <p>
            Building a connected, transparent and empowered
            village community.
          </p>
          <div className="gs-dash-today">
            <CalendarDays size={16} />
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </div>
        </div>

        <Landmark className="gs-dash-banner-icon" size={130} />
      </div>

      {error && (
        <div className="gs-dash-error" role="alert">
          {error}
        </div>
      )}

      {loading && (
        <p role="status" className="gs-dash-muted">
          Loading dashboard statistics...
        </p>
      )}

      {!loading && !error && (
        <>
          {/* Statistics cards */}
          <div className="gs-dash-stats">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <Link
                  key={stat.label}
                  to={stat.path}
                  className="gs-dash-stat"
                >
                  <div className="gs-dash-stat-top">
                    <div className={`gs-dash-icon ${stat.color}`}>
                      <Icon size={22} />
                    </div>
                    <ArrowRight size={16} />
                  </div>

                  <span>{stat.label}</span>
                  <strong>{stat.value ?? 0}</strong>
                </Link>
              );
            })}
          </div>

          {/* Complaint chart and quick actions */}
          <div className="gs-dash-two-columns">
            <article className="gs-dash-panel">
              <div className="gs-dash-panel-heading">
                <div>
                  <h2>Complaint Overview</h2>
                  <p>Current complaint status distribution</p>
                </div>
                <MessageSquare size={21} />
              </div>

              <div className="gs-dash-chart-layout">
                <div
                  className="gs-dash-donut"
                  style={{ background: chartBackground }}
                  role="img"
                  aria-label={`Total complaints: ${totalComplaints}`}
                >
                  <div className="gs-dash-donut-center">
                    <strong>{totalComplaints}</strong>
                    <span>Total complaints</span>
                  </div>
                </div>

                <div className="gs-dash-legend">
                  {statusColors.map(({ name, color }) => (
                    <div key={name}>
                      <span
                        className="gs-dash-dot"
                        style={{ backgroundColor: color }}
                      />
                      <span>{name}</span>
                      <strong>{counts[name] ?? 0}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="gs-dash-resolution">
                <div>
                  <span>Resolution rate</span>
                  <strong>{resolutionRate}%</strong>
                </div>

                <div className="gs-dash-progress">
                  <span style={{ width: `${resolutionRate}%` }} />
                </div>
              </div>
            </article>

            <article className="gs-dash-panel">
              <div className="gs-dash-panel-heading">
                <div>
                  <h2>Quick Actions</h2>
                  <p>Access village management modules</p>
                </div>
              </div>

              <div className="gs-dash-actions">
                {quickActions.map((action) => {
                  const Icon = action.icon;

                  return (
                    <Link key={action.path} to={action.path}>
                      <Icon size={19} />
                      <span>{action.label}</span>
                      <ArrowRight size={14} />
                    </Link>
                  );
                })}
              </div>
            </article>
          </div>

          {/* Recent complaints */}
          <article className="gs-dash-panel">
            <div className="gs-dash-panel-heading">
              <div>
                <h2>Recent Complaints</h2>
                <p>Latest complaints submitted by citizens</p>
              </div>
              <Link to="/admin/complaints" className="gs-dash-view">
                View all <ArrowRight size={15} />
              </Link>
            </div>

            {complaints.length === 0 ? (
              <p className="gs-dash-empty">No complaints available.</p>
            ) : (
              <div className="gs-dash-table-wrapper">
                <table className="gs-dash-table">
                  <thead>
                    <tr>
                      <th>Complaint</th>
                      <th>Submitted on</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {complaints.map((complaint) => (
                      <tr key={complaint.id}>
                        <td>{complaint.title}</td>
                        <td>{formatDate(complaint.created_at)}</td>
                        <td>
                          <span
                            className={`gs-dash-status ${complaint.status
                              .toLowerCase()
                              .replace(/\s+/g, "-")}`}
                          >
                            {complaint.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>

          {/* Announcements and upcoming events */}
          <div className="gs-dash-two-columns">
            <article className="gs-dash-panel">
              <div className="gs-dash-panel-heading">
                <h2>Recent Announcements</h2>
                <Link
                  to="/admin/announcements"
                  className="gs-dash-view"
                >
                  View all <ArrowRight size={15} />
                </Link>
              </div>

              {announcements.length === 0 && (
                <p className="gs-dash-empty">No announcements yet.</p>
              )}

              {announcements.map((announcement) => (
                <div className="gs-dash-list-item" key={announcement.id}>
                  <div className="gs-dash-icon green">
                    <Megaphone size={19} />
                  </div>

                  <div className="gs-dash-list-content">
                    <strong>{announcement.title}</strong>
                    <small>{formatDate(announcement.created_at)}</small>
                  </div>

                  <span
                    className={`gs-dash-status ${
                      announcement.is_published ? "resolved" : "submitted"
                    }`}
                  >
                    {announcement.is_published ? "Published" : "Draft"}
                  </span>
                </div>
              ))}
            </article>

            <article className="gs-dash-panel">
              <div className="gs-dash-panel-heading">
                <h2>Upcoming Events</h2>
                <Link to="/admin/events" className="gs-dash-view">
                  View all <ArrowRight size={15} />
                </Link>
              </div>

              {events.length === 0 && (
                <p className="gs-dash-empty">No upcoming events.</p>
              )}

              {events.map((event) => (
                <div className="gs-dash-list-item" key={event.id}>
                  <div className="gs-dash-event-date">
                    <strong>{new Date(event.event_date).getDate()}</strong>
                    <small>
                      {new Date(event.event_date).toLocaleDateString(
                        "en-IN",
                        { month: "short" }
                      )}
                    </small>
                  </div>

                  <div className="gs-dash-list-content">
                    <strong>{event.title}</strong>
                    <small>{event.location || "Location not specified"}</small>
                    <small>{formatDate(event.event_date)}</small>
                  </div>
                </div>
              ))}
            </article>
          </div>
        </>
      )}
    </section>
  );
}
