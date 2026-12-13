
import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar.";
import { supabase } from "../lib/supabase";

import {
  Bell,
  CalendarDays,
  Search,
  ArrowRight,
  X,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

type Announcement = {
  id: string;
  title: string;
  category: string;
  description: string;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
};

const categories = [
  "All",
  "Meetings",
  "Community",
  "Schemes",
  "Public Notice",
];

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<
    Announcement[]
  >([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [selected, setSelected] =
    useState<Announcement | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch published announcements from Supabase
  async function fetchAnnouncements() {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("announcements")
        .select(
          "id, title, category, description, is_published, published_at, created_at"
        )
        .eq("is_published", true)
        .order("published_at", {
          ascending: false,
          nullsFirst: false,
        })
        .order("created_at", {
          ascending: false,
        });

      if (fetchError) {
        throw new Error(fetchError.message);
      }

      const records = data || [];

      setAnnouncements(records);

      setSelected((previous) =>
        previous
          ? records.find((item) => item.id === previous.id) || null
          : null
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load announcements."
      );

      setAnnouncements([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  }

  // Load announcements when the page opens
  useEffect(() => {
    void fetchAnnouncements();
  }, []);

  // Close announcement popup using Escape key
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelected(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Search and category filtering
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return announcements.filter((item) => {
      const matchesCategory =
        category === "All" || item.category === category;

      const matchesSearch =
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [announcements, search, category]);

  // Format publication date
  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <>
      <Navbar />

      <main className="announcement-page">
        {/* Hero section */}
        <section className="announcement-hero">
          <span className="eyebrow">
            GRAM SETU COMMUNITY
          </span>

          <h1>Announcements & Notices</h1>

          <p>
            Stay informed about village meetings, public notices,
            government schemes, and community activities.
          </p>

          <div className="announcement-search">
            <Search size={19} />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search announcements..."
              aria-label="Search announcements"
            />
          </div>
        </section>

        {/* Announcements content */}
        <section className="announcement-content">
          <div className="announcement-toolbar">
            <div className="citizen-announcement-heading">
              <div>
                <h2>Latest Updates</h2>

                <p>
                  {loading
                    ? "Loading announcements..."
                    : error
                    ? "Unable to load announcements"
                    : `${filtered.length} announcements found`}
                </p>
              </div>

              <button
                type="button"
                className="citizen-announcement-refresh"
                onClick={() => void fetchAnnouncements()}
                disabled={loading}
              >
                <RefreshCw size={17} />

                {loading ? "Loading..." : "Refresh"}
              </button>
            </div>

            {/* Category filters */}
            <div className="category-filters">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={
                    category === item
                      ? "filter active"
                      : "filter"
                  }
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Loading state */}
          {loading ? (
            <div className="announcement-empty">
              <RefreshCw
                size={30}
                className="citizen-announcement-spinner"
              />

              <h3>Loading announcements...</h3>

              <p>Please wait while we fetch village updates.</p>
            </div>
          ) : error ? (
            /* Error state */
            <div
              className="citizen-announcement-error"
              role="alert"
            >
              <AlertCircle size={25} />

              <h3>Unable to load announcements</h3>

              <p>{error}</p>

              <button
                type="button"
                className="primary-button"
                onClick={() => void fetchAnnouncements()}
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            /* Empty state */
            <div className="announcement-empty">
              <Bell size={32} />

              <h3>No announcements found</h3>

              <p>
                {announcements.length === 0
                  ? "There are no published announcements at the moment. Please check again later."
                  : "No announcements match your search or selected category."}
              </p>

              {announcements.length > 0 && (
                <button
                  type="button"
                  className="citizen-announcement-refresh"
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            /* Announcement cards */
            <div className="announcement-list">
              {filtered.map((item) => (
                <article
                  className="notice-card"
                  key={item.id}
                >
                  <div className="notice-icon">
                    <Bell size={23} />
                  </div>

                  <div className="notice-body">
                    <div className="notice-meta">
                      <span className="notice-category">
                        {item.category}
                      </span>
                    </div>

                    <h3>{item.title}</h3>

                    <p>{item.description}</p>

                    <div className="notice-footer">
                      <span>
                        <CalendarDays size={15} />

                        {formatDate(
                          item.published_at ||
                            item.created_at
                        )}
                      </span>

                      <button
                        type="button"
                        className="notice-details"
                        onClick={() => setSelected(item)}
                      >
                        Read details
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Announcement details popup */}
      {selected && (
        <div
          className="modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <section
            className="notice-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notice-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setSelected(null)}
              aria-label="Close announcement"
            >
              <X size={20} />
            </button>

            <span className="notice-category">
              {selected.category}
            </span>

            <h2 id="notice-title">
              {selected.title}
            </h2>

            <p className="citizen-announcement-description">
              {selected.description}
            </p>

            <p className="modal-date">
              Published date:{" "}
              {formatDate(
                selected.published_at ||
                  selected.created_at
              )}
            </p>
          </section>
        </div>
      )}
    </>
  );
}
