import "./AdminUI.css";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  UserRound,
  LogOut,
  ShieldCheck,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type AdminHeaderProps = {
  name: string;
};

export default function AdminHeader({
  name,
}: AdminHeaderProps) {
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setLoggingOut(true);
    setError("");

    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      setLoggingOut(false);
      return;
    }

    navigate("/login", { replace: true });
  }

  return (
    <header className="admin-top-header">
      <div className="admin-header-title">
        <ShieldCheck size={23} />
        <span>Administration Portal</span>
      </div>

      <div className="admin-header-actions">
        <Link className="admin-ui-notification" to="/admin/notifications" aria-label="Manage notifications"><Bell size={20} /></Link>
        <div className="admin-user-info">
          <UserRound size={21} />

          <div>
            <strong>{name}</strong>
            <small>Administrator</small>
          </div>
        </div>

        <button
          className="admin-logout-button"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut size={18} />
          {loggingOut ? "Logging out..." : "Logout"}
        </button>

        {error && <p role="alert">{error}</p>}
      </div>
    </header>
  );
}