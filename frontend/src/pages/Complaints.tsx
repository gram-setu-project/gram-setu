
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.";
import { supabase } from "../lib/supabase";
import {
  FileText,
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

type Complaint = {
  id: string;
  reference_number: string;
  title: string;
  category: string;
  description: string;
  status: "Submitted" | "In Progress" | "Resolved" | "Rejected";
  created_at: string;
  admin_response: string | null;
};

export default function Complaints() {
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Water Supply");
  const [description, setDescription] = useState("");
  const [trackingId, setTrackingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Load complaints belonging to the logged-in citizen
  useEffect(() => {
    async function loadComplaints() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {
          navigate("/login", { replace: true });
          return;
        }

        const { data, error: fetchError } = await supabase
          .from("complaints")
          .select(
            "id, reference_number, title, category, description, status, created_at, admin_response"
          )
          .eq("citizen_id", authData.user.id)
          .order("created_at", { ascending: false });

        if (fetchError) throw fetchError;

        setComplaints((data || []) as Complaint[]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load complaints."
        );
      } finally {
        setLoading(false);
      }
    }

    loadComplaints();
  }, [navigate]);

  // Submit a complaint to Supabase
  async function submitComplaint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        navigate("/login");
        return;
      }

      const referenceNumber =
        `GS-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

      const { data, error: insertError } = await supabase
        .from("complaints")
        .insert({
          reference_number: referenceNumber,
          citizen_id: authData.user.id,
          title: title.trim(),
          category,
          description: description.trim(),
        })
        .select(
          "id, reference_number, title, category, description, status, created_at, admin_response"
        )
        .single();

      if (insertError) throw insertError;

      setComplaints((previous) => [
        data as Complaint,
        ...previous,
      ]);

      setMessage(
        `Complaint submitted successfully! Your reference ID is ${data.reference_number}.`
      );

      setTitle("");
      setCategory("Water Supply");
      setDescription("");
      setTrackingId(data.reference_number);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your complaint."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Find a complaint using its reference number
  const trackedComplaint = complaints.find(
    (item) =>
      item.reference_number.toLowerCase() ===
      trackingId.trim().toLowerCase()
  );

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function getStatusIcon(status: Complaint["status"]) {
    if (status === "Resolved") return <CheckCircle size={14} />;
    if (status === "In Progress") return <Clock size={14} />;
    return <AlertCircle size={14} />;
  }

  return (
    <>
      <Navbar />

      <main className="complaints-page">
        <section className="complaints-hero">
          <span className="eyebrow">CITIZEN SERVICES</span>
          <h1>Complaints & Grievances</h1>
          <p>
            Report village issues and follow the progress of your complaint.
          </p>
        </section>

        <div className="complaints-grid">
          {/* Submit Complaint */}
          <section className="complaint-panel">
            <h2>
              <FileText size={22} /> Submit a Complaint
            </h2>

            <p className="panel-description">
              Provide the details of the issue you want to report.
            </p>

            <form onSubmit={submitComplaint} className="complaint-form">
              <label htmlFor="complaint-title">Complaint title</label>
              <input
                id="complaint-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Street light not working"
                required
                maxLength={100}
              />

              <label htmlFor="complaint-category">Category</label>
              <select
                id="complaint-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option>Water Supply</option>
                <option>Electricity</option>
                <option>Roads</option>
                <option>Cleanliness</option>
                <option>Public Safety</option>
                <option>Other</option>
              </select>

              <label htmlFor="complaint-description">Description</label>
              <textarea
                id="complaint-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the issue and its location..."
                rows={5}
                required
                maxLength={1000}
              />

              <button
                type="submit"
                className="primary-button"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit Complaint"}
              </button>

              {message && (
                <p className="form-success" role="status">
                  {message}
                </p>
              )}

              {error && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}
            </form>
          </section>

          {/* Track Complaint */}
          <section className="complaint-panel">
            <h2>
              <Search size={22} /> Track a Complaint
            </h2>

            <p className="panel-description">
              Enter the reference ID received after submission.
            </p>

            <form
              onSubmit={(event) => event.preventDefault()}
              className="tracking-form"
            >
              <input
                value={trackingId}
                onChange={(event) => setTrackingId(event.target.value)}
                placeholder="e.g. GS-123456"
                aria-label="Complaint reference ID"
              />
            </form>

            {trackingId.trim() && (
              trackedComplaint ? (
                <div className="tracked-result">
                  <strong>{trackedComplaint.title}</strong>
                  <p>
                    Reference: {trackedComplaint.reference_number}
                  </p>
                  <p>Category: {trackedComplaint.category}</p>
                  <p>
                    Date: {formatDate(trackedComplaint.created_at)}
                  </p>
                  <p>
                    Status: <b>{trackedComplaint.status}</b>
                  </p>

                  {trackedComplaint.admin_response && (
                    <p>
                      Admin response: {trackedComplaint.admin_response}
                    </p>
                  )}
                </div>
              ) : (
                <p className="panel-description">
                  No matching complaint found in your account.
                </p>
              )
            )}

            <h3 className="recent-heading">My Recent Complaints</h3>

            <div className="complaint-list">
              {loading ? (
                <p className="panel-description">
                  Loading your complaints...
                </p>
              ) : complaints.length === 0 ? (
                <p className="panel-description">
                  You have not submitted any complaints yet.
                </p>
              ) : (
                complaints.map((item) => (
                  <article key={item.id} className="complaint-item">
                    <div>
                      <strong>{item.title}</strong>
                      <p>
                        {item.reference_number} · {item.category}
                      </p>
                      <p>{formatDate(item.created_at)}</p>
                    </div>

                    <span
                      className={`status status-${item.status
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {getStatusIcon(item.status)}
                      {item.status}
                    </span>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
