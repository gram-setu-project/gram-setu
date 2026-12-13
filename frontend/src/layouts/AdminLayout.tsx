import { useEffect, useState } from "react";
import { Outlet, Navigate } from "react-router-dom";

import AdminSidebar from "../pages/admin/AdminSidebar";
import AdminHeader from "../pages/admin/AdminHeader";
import { supabase } from "../lib/supabase";

type AdminProfile = {
  full_name: string;
  role: string;
};

export default function AdminLayout() {
  const [admin, setAdmin] =
    useState<AdminProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [redirect, setRedirect] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAdmin() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (authError || !user) {
          setRedirect("/login");
          return;
        }

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .single();

        if (!active) return;

        if (profileError || !profile) {
          setError("Unable to verify your account.");
          return;
        }

        if (profile.role !== "admin") {
          setRedirect("/dashboard");
          return;
        }

        setAdmin(profile);
      } catch {
        if (active) {
          setError("Unable to connect to Supabase.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    checkAdmin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) {
        setAdmin(null);
        setRedirect("/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="admin-loading">
        Loading Admin Portal...
      </div>
    );
  }

  if (redirect) {
    return <Navigate to={redirect} replace />;
  }

  if (error) {
    return (
      <div className="admin-loading" role="alert">
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <div className="admin-main-area">
        <AdminHeader name={admin.full_name} />

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}