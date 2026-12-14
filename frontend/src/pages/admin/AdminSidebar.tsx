
import { useState } from "react";
import { NavLink, Link } from "react-router-dom";

import {
  LayoutDashboard,
  MessageSquare,
  Megaphone,
  Bell,
  Vote,
  Landmark,
  CalendarDays,
  Briefcase,
  Building2,
  Users,
  ShieldCheck,
  ChevronRight,
  Home,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";

import "./AdminSidebar.css";

const navigationGroups = [
  {
    label: "OVERVIEW",
    links: [
      {
        title: "Dashboard",
        path: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "VILLAGE MANAGEMENT",
    links: [
      {
        title: "Complaints",
        path: "/admin/complaints",
        icon: MessageSquare,
      },
      {
        title: "Announcements",
        path: "/admin/announcements",
        icon: Megaphone,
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
    ],
  },
  {
    label: "USER MANAGEMENT",
    links: [
      {
        title: "Citizens",
        path: "/admin/citizens",
        icon: Users,
      },
      {
        title: "Notifications",
        path: "/admin/notifications",
        icon: Bell,
      },
    ],
  },
];

export default function AdminSidebar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <aside className="admin-sidebar gs-admin-sidebar">
      {/* Brand section */}
      <div className="gs-sidebar-brand">
        <div className="gs-sidebar-logo">
          <ShieldCheck size={27} />
        </div>

        <div className="gs-sidebar-brand-text">
          <h2>Gram Setu</h2>
          <small>Administration Portal</small>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="gs-sidebar-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="gs-sidebar-body"
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>

      <div
        id="gs-sidebar-body"
        className={`gs-sidebar-body ${
          menuOpen ? "is-open" : ""
        }`}
      >
        {/* Navigation groups */}
        <nav
          className="gs-sidebar-navigation"
          aria-label="Admin navigation"
        >
          {navigationGroups.map((group) => (
            <div
              className="gs-sidebar-group"
              key={group.label}
            >
              <p className="gs-sidebar-label">
                {group.label}
              </p>

              <div className="gs-sidebar-links">
                {group.links.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/admin"}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `gs-sidebar-link ${
                          isActive ? "active" : ""
                        }`
                      }
                    >
                      <Icon
                        size={19}
                        className="gs-sidebar-link-icon"
                      />

                      <span>{item.title}</span>

                      <ChevronRight
                        size={15}
                        className="gs-sidebar-arrow"
                      />
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer section */}
        <div className="gs-sidebar-footer">
          <Link
            to="/"
            className="gs-sidebar-website"
            onClick={() => setMenuOpen(false)}
          >
            <Home size={18} />

            <span>Visit Village Website</span>

            <ArrowUpRight size={15} />
          </Link>

          <div className="gs-sidebar-footer-info">
            <ShieldCheck size={20} />

            <div>
              <strong>Gram Panchayat</strong>
              <small>Administration Portal</small>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
