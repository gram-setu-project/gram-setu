
import { useEffect, useState } from "react";
import {
  FileText,
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Save,
  RefreshCw,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type ComplaintStatus =
  | "Submitted"
  | "In Progress"
  | "Resolved"
  | "Rejected";

type Complaint = {
  id: string;
  reference_number: string;
  citizen_id: string;
  title: string;
  category: string;
  description: string;
  status: ComplaintStatus;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
  citizen_name?: string;
};

const statuses: ComplaintStatus[] = [
  "Submitted",
  "In Progress",
  "Resolved",
  "Rejected",
];

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [drafts, setDrafts] = useState<
    Record<string, {
      status: ComplaintStatus;
      response: string;
    }>
  >({});

  // Fetch complaints from Supabase
  async function fetchComplaints() {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("complaints")
        .select("*")
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      const complaintData = (data ?? []) as Complaint[];

      // Fetch citizen names
      const citizenIds = [
        ...new Set(
          complaintData.map((item) => item.citizen_id)
        ),
      ];

      let profiles: {
        id: string;
        full_name: string;
      }[] = [];

      if (citizenIds.length > 0) {
        const { data: profileData, error: profileError } =
          await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", citizenIds);

        if (profileError) throw profileError;

        profiles = profileData ?? [];
      }

      const result = complaintData.map((complaint) => ({
        ...complaint,
        citizen_name:
          profiles.find(
            (profile) => profile.id === complaint.citizen_id
          )?.full_name || "Unknown Citizen",
      }));

      setComplaints(result);

      const initialDrafts: Record<
        string,
        {
          status: ComplaintStatus;
          response: string;
        }
      > = {};

      result.forEach((complaint) => {
        initialDrafts[complaint.id] = {
          status: complaint.status,
          response: complaint.admin_response ?? "",
        };
      });

      setDrafts(initialDrafts);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to fetch complaints."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchComplaints();
  }, []);

  // Update complaint status and admin response
  async function saveComplaint(id: string) {
    const draft = drafts[id];

    if (!draft) return;

    setSavingId(id);
    setError("");
    setMessage("");

    try {
      const { data, error: updateError } = await supabase
        .from("complaints")
        .update({
          status: draft.status,
          admin_response: draft.response.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (updateError) throw updateError;

      setComplaints((previous) =>
        previous.map((complaint) =>
          complaint.id === id
            ? {
                ...complaint,
                status: data.status,
                admin_response: data.admin_response,
                updated_at: data.updated_at,
              }
            : complaint
        )
      );

      setMessage("Complaint updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update complaint."
      );
    } finally {
      setSavingId(null);
    }
  }

  // Search and filter complaints
  const filteredComplaints = complaints.filter((complaint) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      complaint.title,
      complaint.category,
      complaint.reference_number,
      complaint.citizen_name ?? "",
    ].some((value) =>
      value.toLowerCase().includes(query)
    );

    const matchesStatus =
      statusFilter === "All" ||
      complaint.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalComplaints = complaints.length;

  const submittedCount = complaints.filter(
    (item) => item.status === "Submitted"
  ).length;

  const inProgressCount = complaints.filter(
    (item) => item.status === "In Progress"
  ).length;

  const resolvedCount = complaints.filter(
    (item) => item.status === "Resolved"
  ).length;

  const rejectedCount = complaints.filter(
    (item) => item.status === "Rejected"
  ).length;

  return (
    <div className="admin-complaints-page admin-ui-complaints">

      {/* Page heading */}
      <section className="admin-heading">
        <div className="admin-heading-icon">
          <FileText size={28} />
        </div>

        <div>
          <span className="eyebrow">GRIEVANCE MANAGEMENT</span>
          <h1>Manage Complaints</h1>
          <p>
            Review, respond to and resolve citizen complaints.
          </p>
        </div>
      </section>

      {/* Complaint statistics */}
      <section className="admin-complaint-stats">

        <article className="complaint-stat-card">
          <FileText size={23} color="#164b35" />
          <span>Total Complaints</span>
          <strong>{totalComplaints}</strong>
        </article>

        <article className="complaint-stat-card">
          <AlertCircle size={23} color="#b7791f" />
          <span>Submitted</span>
          <strong>{submittedCount}</strong>
        </article>

        <article className="complaint-stat-card">
          <Clock size={23} color="#2563eb" />
          <span>In Progress</span>
          <strong>{inProgressCount}</strong>
        </article>

        <article className="complaint-stat-card">
          <CheckCircle size={23} color="#15803d" />
          <span>Resolved</span>
          <strong>{resolvedCount}</strong>
        </article>

        <article className="complaint-stat-card">
          <XCircle size={23} color="#dc2626" />
          <span>Rejected</span>
          <strong>{rejectedCount}</strong>
        </article>

      </section>

      {/* Search and filters */}
      <section className="admin-panel">

        <div className="complaint-filter-bar">

          <div className="complaint-search-box">
            <Search size={19} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search complaints..."
              aria-label="Search complaints"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by complaint status"
          >
            <option value="All">All Status</option>

            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <button
            className="refresh-complaints-button"
            onClick={fetchComplaints}
            disabled={loading || savingId !== null}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>

        <p className="panel-description">
          {filteredComplaints.length} complaint(s) found
        </p>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className="form-success" role="status">
            {message}
          </p>
        )}

        {loading ? (
          <p>Loading complaints...</p>
        ) : filteredComplaints.length === 0 ? (
          <p>No complaints found.</p>
        ) : (
          <div className="admin-complaints-list">

            {filteredComplaints.map((complaint) => (
              <article
                key={complaint.id}
                className="admin-complaint-card"
              >

                <div className="admin-complaint-card-header">
                  <div>
                    <h3>{complaint.title}</h3>

                    <p className="complaint-reference">
                      {complaint.reference_number}
                    </p>
                  </div>

                  <span
                    className={`status status-${complaint.status
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {complaint.status}
                  </span>
                </div>

                <div className="admin-complaint-details">
                  <p>
                    <strong>Citizen:</strong>{" "}
                    {complaint.citizen_name}
                  </p>

                  <p>
                    <strong>Category:</strong>{" "}
                    {complaint.category}
                  </p>

                  <p>
                    <strong>Submitted on:</strong>{" "}
                    {new Date(
                      complaint.created_at
                    ).toLocaleDateString("en-IN")}
                  </p>
                </div>

                <div className="admin-complaint-description">
                  <strong>Complaint Description</strong>
                  <p>{complaint.description}</p>
                </div>

                <div className="admin-complaint-actions">

                  <label htmlFor={`status-${complaint.id}`}>
                    Update Status
                  </label>

                  <select
                    id={`status-${complaint.id}`}
                    value={
                      drafts[complaint.id]?.status ??
                      complaint.status
                    }
                    disabled={savingId === complaint.id}
                    onChange={(e) =>
                      setDrafts((previous) => ({
                        ...previous,
                        [complaint.id]: {
                          ...previous[complaint.id],
                          status: e.target.value as ComplaintStatus,
                        },
                      }))
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <label htmlFor={`response-${complaint.id}`}>
                    Admin Response
                  </label>

                  <textarea
                    id={`response-${complaint.id}`}
                    rows={4}
                    maxLength={2000}
                    placeholder="Enter an official response..."
                    value={
                      drafts[complaint.id]?.response ?? ""
                    }
                    disabled={savingId === complaint.id}
                    onChange={(e) =>
                      setDrafts((previous) => ({
                        ...previous,
                        [complaint.id]: {
                          ...previous[complaint.id],
                          response: e.target.value,
                        },
                      }))
                    }
                  />

                  <button
                    className="primary-button"
                    onClick={() => saveComplaint(complaint.id)}
                    disabled={savingId !== null}
                  >
                    <Save size={17} />

                    {savingId === complaint.id
                      ? "Saving..."
                      : "Save Changes"}
                  </button>

                </div>

              </article>
            ))}

          </div>
        )}

      </section>
    </div>
  );
}
