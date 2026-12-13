
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";

import {
  Bell,
  FileText,
  Vote,
  Plus,
  Trash2,
  ShieldCheck,
  CheckCircle,
} from "lucide-react";

type Notice = {
  id: number;
  title: string;
  category: string;
  description: string;
};

type Complaint = {
  id: string;
  reference_number: string;
  citizen_id: string;
  title: string;
  category: string;
  description: string;
  status: "Submitted" | "In Progress" | "Resolved" | "Rejected";
  admin_response: string | null;
  created_at: string;
};

const sampleNotices: Notice[] = [
  {
    id: 1,
    title: "Gram Sabha Meeting",
    category: "Meetings",
    description: "Village residents are invited to the Gram Sabha meeting.",
  },
  {
    id: 2,
    title: "Village Cleanliness Drive",
    category: "Community",
    description: "Join the upcoming village cleanliness drive.",
  },
];

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  // Existing announcement section (temporary localStorage)
  const [notices, setNotices] = useState<Notice[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Meetings");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");

  // Supabase complaint management
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [responses, setResponses] = useState<Record<string, string>>({});

  // Check admin authentication and load complaints
  useEffect(() => {
    let active = true;

    async function initializeAdmin() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {
          navigate("/login", { replace: true });
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .single();

        if (profileError) throw profileError;

        if (profile.role !== "admin") {
          navigate("/dashboard", { replace: true });
          return;
        }

        // Load all complaints using the admin RLS policy
        const { data: complaintData, error: complaintError } =
          await supabase
            .from("complaints")
            .select(
              "id, reference_number, citizen_id, title, category, description, status, admin_response, created_at"
            )
            .order("created_at", { ascending: false });

        if (complaintError) throw complaintError;

        if (!active) return;

        setComplaints((complaintData || []) as Complaint[]);

        // Keep the existing announcement feature temporarily
        const savedNotices = localStorage.getItem("gramsetu-admin-notices");

        setNotices(
          savedNotices
            ? JSON.parse(savedNotices) as Notice[]
            : sampleNotices
        );

        setAuthorized(true);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load admin dashboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    initializeAdmin();

    return () => {
      active = false;
    };
  }, [navigate]);

  // Existing announcement functions (temporary localStorage)
  function addNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const notice: Notice = {
      id: Date.now(),
      title,
      category,
      description,
    };

    const updated = [notice, ...notices];

    setNotices(updated);
    localStorage.setItem(
      "gramsetu-admin-notices",
      JSON.stringify(updated)
    );

    setTitle("");
    setDescription("");
    setMessage("Announcement added to this browser.");
  }

  function deleteNotice(id: number) {
    const updated = notices.filter((notice) => notice.id !== id);

    setNotices(updated);
    localStorage.setItem(
      "gramsetu-admin-notices",
      JSON.stringify(updated)
    );
  }

  // Update complaint status in Supabase
  async function updateComplaintStatus(
    complaintId: string,
    status: Complaint["status"]
  ) {
    setError("");
    setSavingId(complaintId);

    try {
      const { data, error: updateError } = await supabase
        .from("complaints")
        .update({
          status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", complaintId)
        .select("id, status")
        .single();

      if (updateError) throw updateError;

      setComplaints((previous) =>
        previous.map((item) =>
          item.id === complaintId
            ? { ...item, status: data.status }
            : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update complaint status."
      );
    } finally {
      setSavingId(null);
    }
  }

  // Save admin response in Supabase
  async function saveAdminResponse(complaintId: string) {
    setError("");
    setSavingId(complaintId);

    try {
      const response = (responses[complaintId] || "").trim();

      const { error: updateError } = await supabase
        .from("complaints")
        .update({
          admin_response: response || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", complaintId);

      if (updateError) throw updateError;

      setComplaints((previous) =>
        previous.map((item) =>
          item.id === complaintId
            ? { ...item, admin_response: response || null }
            : item
        )
      );

      setMessage("Admin response saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save admin response."
      );
    } finally {
      setSavingId(null);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (loading) {
    return (
      <>
        <main className="admin-page">
          <p>Loading admin dashboard...</p>
        </main>
      </>
    );
  }

  if (!authorized) {
    return (
      <>
        <main className="admin-page">
          <p className="auth-error">
            {error || "You are not authorized to access this page."}
          </p>
        </main>
      </>
    );
  }

  return (
    <>
    

      <main className="admin-page">
        <section className="admin-heading">
          <div className="admin-heading-icon">
            <ShieldCheck size={28} />
          </div>

          <div>
            <span className="eyebrow">GRAM PANCHAYAT</span>
            <h1>Admin Dashboard</h1>
            <p>
              Manage community announcements and review complaints.
            </p>
          </div>
        </section>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <section className="admin-stats">
          <article>
            <Bell size={23} />
            <span>Total Announcements</span>
            <strong>{notices.length}</strong>
          </article>

          <article>
            <FileText size={23} />
            <span>Total Complaints</span>
            <strong>{complaints.length}</strong>
          </article>

          <article>
            <Vote size={23} />
            <span>Pending Complaints</span>
            <strong>
              {complaints.filter(
                (item) =>
                  item.status === "Submitted" ||
                  item.status === "In Progress"
              ).length}
            </strong>
          </article>
        </section>

        {/* Announcement section - temporary localStorage */}
        <section className="admin-panel">
          <h2>
            <Plus size={21} /> Publish an Announcement
          </h2>

          <form className="admin-form" onSubmit={addNotice}>
            <label htmlFor="notice-title">Announcement title</label>

            <input
              id="notice-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={120}
              placeholder="Enter announcement title"
            />

            <label htmlFor="notice-category">Category</label>

            <select
              id="notice-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>Meetings</option>
              <option>Community</option>
              <option>Schemes</option>
              <option>Public Notice</option>
            </select>

            <label htmlFor="notice-description">Description</label>

            <textarea
              id="notice-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
              maxLength={1000}
              placeholder="Enter announcement details"
            />

            <button className="primary-button" type="submit">
              <Plus size={17} /> Publish Announcement
            </button>

            {message && (
              <p className="form-success">{message}</p>
            )}
          </form>
        </section>

        <section className="admin-panel">
          <h2>
            <Bell size={21} /> Manage Announcements
          </h2>

          {notices.length === 0 ? (
            <p>No announcements available.</p>
          ) : (
            <div className="admin-list">
              {notices.map((notice) => (
                <article key={notice.id} className="admin-list-item">
                  <div>
                    <strong>{notice.title}</strong>
                    <p>
                      {notice.category} · {notice.description}
                    </p>
                  </div>

                  <button
                    className="delete-button"
                    onClick={() => deleteNotice(notice.id)}
                    aria-label={`Delete ${notice.title}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Supabase Complaint Management */}
        <section className="admin-panel">
          <h2>
            <FileText size={21} /> Review Citizen Complaints
          </h2>

          <p className="panel-description">
            Review complaints submitted by citizens and update their progress.
          </p>

          {complaints.length === 0 ? (
            <p>No complaints have been submitted yet.</p>
          ) : (
            <div className="admin-list">
              {complaints.map((complaint) => (
                <article
                  key={complaint.id}
                  className="admin-list-item"
                >
                  <div style={{ width: "100%" }}>
                    <strong>{complaint.title}</strong>

                    <p>
                      Reference: {complaint.reference_number}
                    </p>

                    <p>
                      Category: {complaint.category} · Date:{" "}
                      {formatDate(complaint.created_at)}
                    </p>

                    <p>
                      Citizen ID: {complaint.citizen_id}
                    </p>

                    <p>
                      Description: {complaint.description}
                    </p>

                    <label htmlFor={`status-${complaint.id}`}>
                      Update status
                    </label>

                    <select
                      id={`status-${complaint.id}`}
                      value={complaint.status}
                      disabled={savingId === complaint.id}
                      onChange={(e) =>
                        updateComplaintStatus(
                          complaint.id,
                          e.target.value as Complaint["status"]
                        )
                      }
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Rejected">Rejected</option>
                    </select>

                    <label htmlFor={`response-${complaint.id}`}>
                      Admin response
                    </label>

                    <textarea
                      id={`response-${complaint.id}`}
                      rows={3}
                      maxLength={1000}
                      value={
                        responses[complaint.id] ??
                        complaint.admin_response ??
                        ""
                      }
                      placeholder="Write a response to the citizen..."
                      onChange={(e) =>
                        setResponses((previous) => ({
                          ...previous,
                          [complaint.id]: e.target.value,
                        }))
                      }
                    />

                    <button
                      type="button"
                      className="primary-button"
                      disabled={savingId === complaint.id}
                      onClick={() =>
                        saveAdminResponse(complaint.id)
                      }
                    >
                      <CheckCircle size={16} />
                      {savingId === complaint.id
                        ? "Saving..."
                        : "Save Response"}
                    </button>

                    {complaint.admin_response && (
                      <p className="form-success">
                        Previously saved response:{" "}
                        {complaint.admin_response}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
