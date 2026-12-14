
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  Bell,
  Plus,
  Pencil,
  Trash2,
  Search,
  Eye,
  EyeOff,
  RefreshCw,
  X,
  CheckCircle,
  FileText,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type Announcement = {
  id: string;
  title: string;
  category: string;
  description: string;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

const categories = [
  "Meetings",
  "Community",
  "Schemes",
  "Public Notice",
];

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState<
    Announcement[]
  >([]);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Meetings");
  const [description, setDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Fetch announcements from Supabase
  async function fetchAnnouncements() {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setAnnouncements(data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load announcements."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchAnnouncements();
  }, []);

  // Reset announcement form
  function resetForm() {
    setTitle("");
    setCategory("Meetings");
    setDescription("");
    setIsPublished(true);
    setEditingId(null);
  }

  // Create or update announcement
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!title.trim() || !description.trim()) {
      setError("Please enter the title and description.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in again.");
      }

      const existing = announcements.find(
        (item) => item.id === editingId
      );

      const announcementData = {
        title: title.trim(),
        category,
        description: description.trim(),
        is_published: isPublished,
        published_at: isPublished
          ? existing?.published_at || new Date().toISOString()
          : null,
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from("announcements")
          .update(announcementData)
          .eq("id", editingId)
          .select("id")
          .single();

        if (error) throw error;

        setMessage("Announcement updated successfully.");
      } else {
        const { error } = await supabase
          .from("announcements")
          .insert({
            ...announcementData,
            created_by: user.id,
          })
          .select("id")
          .single();

        if (error) throw error;

        setMessage(
          isPublished
            ? "Announcement published successfully."
            : "Announcement saved as a draft."
        );
      }

      resetForm();
      await fetchAnnouncements();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save announcement."
      );
    } finally {
      setSaving(false);
    }
  }

  // Load announcement into edit form
  function editAnnouncement(announcement: Announcement) {
    setEditingId(announcement.id);
    setTitle(announcement.title);
    setCategory(announcement.category);
    setDescription(announcement.description);
    setIsPublished(announcement.is_published);

    setMessage("");
    setError("");

    document
      .getElementById("announcement-form")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  // Delete announcement
  async function deleteAnnouncement(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this announcement?"
    );

    if (!confirmed) return;

    setMessage("");
    setError("");
    setActionId(id);

    try {
      const { error } = await supabase
        .from("announcements")
        .delete()
        .eq("id", id)
        .select("id")
        .single();

      if (error) throw error;

      if (editingId === id) resetForm();

      setMessage("Announcement deleted successfully.");
      await fetchAnnouncements();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete announcement."
      );
    } finally {
      setActionId(null);
    }
  }

  // Publish or unpublish announcement
  async function togglePublish(announcement: Announcement) {
    setMessage("");
    setError("");
    setActionId(announcement.id);

    try {
      const newStatus = !announcement.is_published;

      const { error } = await supabase
        .from("announcements")
        .update({
          is_published: newStatus,
          published_at: newStatus
            ? new Date().toISOString()
            : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", announcement.id)
        .select("id")
        .single();

      if (error) throw error;

      setMessage(
        newStatus
          ? "Announcement published successfully."
          : "Announcement unpublished successfully."
      );

      if (editingId === announcement.id) {
        setIsPublished(newStatus);
      }

      await fetchAnnouncements();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to change publication status."
      );
    } finally {
      setActionId(null);
    }
  }

  // Search and filter announcements
  const filteredAnnouncements = announcements.filter((item) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      item.title.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);

    const matchesCategory =
      categoryFilter === "All" ||
      item.category === categoryFilter;

    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Published" && item.is_published) ||
      (statusFilter === "Draft" && !item.is_published);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const publishedCount = announcements.filter(
    (item) => item.is_published
  ).length;

  const draftCount = announcements.filter(
    (item) => !item.is_published
  ).length;

  return (
    <main className="admin-page admin-ui-announcements">
      {/* Page heading */}
      <section className="admin-heading">
        <div className="admin-heading-icon">
          <Bell size={28} />
        </div>

        <div>
          <span className="eyebrow">NOTICE MANAGEMENT</span>
          <h1>Manage Announcements</h1>
          <p>
            Create, publish and manage village announcements
            and public notices.
          </p>
        </div>
      </section>

      {/* Statistics */}
      <section className="admin-stats">
        <article>
          <Bell size={23} />
          <span>Total Announcements</span>
          <strong>{loading ? "..." : announcements.length}</strong>
        </article>

        <article>
          <CheckCircle size={23} />
          <span>Published Announcements</span>
          <strong>{loading ? "..." : publishedCount}</strong>
        </article>

        <article>
          <FileText size={23} />
          <span>Draft Announcements</span>
          <strong>{loading ? "..." : draftCount}</strong>
        </article>
      </section>

      {/* Create and edit form */}
      <section className="admin-panel" id="announcement-form">
        <h2>
          {editingId ? <Pencil size={21} /> : <Plus size={21} />}

          {editingId
            ? "Edit Announcement"
            : "Create Announcement"}
        </h2>

        <form className="admin-form" onSubmit={handleSubmit}>
          <label htmlFor="announcement-title">
            Announcement title
          </label>

          <input
            id="announcement-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter announcement title"
            required
            maxLength={120}
          />

          <label htmlFor="announcement-category">
            Category
          </label>

          <select
            id="announcement-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label htmlFor="announcement-description">
            Description
          </label>

          <textarea
            id="announcement-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter announcement details..."
            rows={5}
            required
            maxLength={2000}
          />

          <label className="announcement-publish-option">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />

            <span>Publish immediately</span>
          </label>

          <p className="announcement-help">
            Uncheck this option to save the announcement as a draft.
          </p>

          <div className="announcement-form-actions">
            <button
              type="submit"
              className="primary-button"
              disabled={saving || actionId !== null}
            >
              {editingId ? <Pencil size={17} /> : <Plus size={17} />}

              {saving
                ? "Saving..."
                : editingId
                ? "Update Announcement"
                : isPublished
                ? "Publish Announcement"
                : "Save Draft"}
            </button>

            {editingId && (
              <button
                type="button"
                className="announcement-secondary-button"
                onClick={resetForm}
                disabled={saving}
              >
                <X size={17} />
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Manage announcements */}
      <section className="admin-panel">
        <h2>
          <Bell size={21} />
          All Announcements
        </h2>

        {/* Search and filters */}
        <div className="announcement-filters">
          <div className="announcement-search">
            <Search size={18} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search announcements..."
              aria-label="Search announcements"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>

            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by publication status"
          >
            <option value="All">All Status</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>

          <button
            className="announcement-secondary-button"
            onClick={() => {
              setError("");
              void fetchAnnouncements();
            }}
            disabled={loading || saving || actionId !== null}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {message && (
          <p className="form-success" role="status">
            {message}
          </p>
        )}

        {error && (
          <p className="announcement-error" role="alert">
            {error}
          </p>
        )}

        <p className="announcement-help">
          {filteredAnnouncements.length} announcement(s) found
        </p>

        {loading ? (
          <p>Loading announcements...</p>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="announcement-empty">
            <Bell size={32} />
            <h3>No announcements found</h3>
            <p>Create an announcement or change your filters.</p>
          </div>
        ) : (
          <div className="announcement-admin-list">
            {filteredAnnouncements.map((item) => (
              <article
                key={item.id}
                className="announcement-admin-card"
              >
                <div className="announcement-card-heading">
                  <div>
                    <h3>{item.title}</h3>

                    <p className="announcement-meta">
                      {item.category} ·{" "}
                      {new Date(item.created_at).toLocaleDateString(
                        "en-IN",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </p>
                  </div>

                  <span
                    className={
                      item.is_published
                        ? "announcement-badge published"
                        : "announcement-badge draft"
                    }
                  >
                    {item.is_published ? "Published" : "Draft"}
                  </span>
                </div>

                <p className="announcement-body">
                  {item.description}
                </p>

                <div className="announcement-card-actions">
                  <button
                    className="announcement-secondary-button"
                    onClick={() => editAnnouncement(item)}
                    disabled={saving || actionId !== null}
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    className="announcement-secondary-button"
                    onClick={() => togglePublish(item)}
                    disabled={saving || actionId !== null}
                  >
                    {item.is_published ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}

                    {item.is_published ? "Unpublish" : "Publish"}
                  </button>

                  <button
                    className="announcement-delete-button"
                    onClick={() => deleteAnnouncement(item.id)}
                    disabled={saving || actionId !== null}
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
