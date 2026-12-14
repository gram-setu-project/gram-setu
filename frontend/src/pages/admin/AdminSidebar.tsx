import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Bell,
  Vote,
  Landmark,
  CalendarDays,
  Briefcase,
  Building2,
  Users,
  ShieldCheck,
} from "lucide-react";

const adminLinks = [
  { title: "Notifications", path: "/admin/notifications", icon: Bell },
  {
    title: "Dashboard",
    path: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "Complaints",
    path: "/admin/complaints",
    icon: FileText,
  },
  {
    title: "Announcements",
    path: "/admin/announcements",
    icon: Bell,
  },
  {
    title: "Polls",
    path: "/admin/polls",
    icon: Vote,
  },
  {
    title: "Services",
    path: "/admin/services",
    icon: Landmark,
  },
  {
    title: "Events",
    path: "/admin/events",
    icon: CalendarDays,
  },
  {
    title: "Jobs",
    path: "/admin/jobs",
    icon: Briefcase,
  },
  {
    title: "Village Information",
    path: "/admin/village-info",
    icon: Building2,
  },
  {
    title: "Citizens",
    path: "/admin/citizens",
    icon: Users,
  },
];

export default function AdminSidebar() {
  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <ShieldCheck size={32} />

        <div>
          <h2>Gram Setu</h2>
          <small>Administration Portal</small>
        </div>
      </div>

      <p className="admin-sidebar-label">
        MANAGEMENT
      </p>

      <nav className="admin-sidebar-nav">
        {adminLinks.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                `admin-nav-link ${
                  isActive ? "active" : ""
                }`
              }
            >
              <Icon size={20} />
              <span>{item.title}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="admin-sidebar-footer">
        <ShieldCheck size={18} />
        <span>Gram Panchayat Administration</span>
      </div>
    </aside>
  );
}