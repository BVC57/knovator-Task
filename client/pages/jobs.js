"use client";
import { useState, useEffect } from "react";
import useSWR from "swr";
import Link from "next/link";

const API_BASE = "http://localhost:4000"; // Change to your server IP if testing on mobile

// Fetcher for SWR
const fetcher = async (url) => {
  const fullUrl = API_BASE + url;
  try {
    const response = await fetch(fullUrl);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching jobs:", error);
    throw error;
  }
};

export default function Jobs() {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch jobs using SWR
  const { data, error, isLoading, mutate } = useSWR(
    `/api/jobs?page=${page}&pageSize=${pageSize}&search=${debouncedSearch}`,
    fetcher,
    {
      refreshInterval: 3000,
      revalidateOnFocus: true,
      dedupingInterval: 1000,
    }
  );

  // Import jobs trigger
  const triggerImport = async () => {
    try {
      setIsImporting(true);
      setImportError(null);
      const response = await fetch(`${API_BASE}/fetch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const result = await response.json();
      if (!response.ok || !result.ok)
        throw new Error(result.error || "Import failed");

      await mutate(); // Refresh jobs after import
    } catch (err) {
      setImportError(err.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
      {/* Header */}
      <div
        style={{
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Imported Jobs</h2>
          {data && (
            <p style={{ color: "#666", fontSize: "14px" }}>
              Total: {data.total || 0} jobs
            </p>
          )}
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={triggerImport}
            disabled={isImporting}
            style={{
              padding: "8px 16px",
              backgroundColor: isImporting ? "#ccc" : "#28a745",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: isImporting ? "not-allowed" : "pointer",
            }}
          >
            {isImporting ? "Importing..." : "Import Jobs"}
          </button>
          <Link href="/imports" style={{ textDecoration: "none" }}>
            <button
              style={{
                padding: "8px 16px",
                backgroundColor: "#007bff",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              View Import History
            </button>
          </Link>
        </div>
      </div>

      {/* Import error */}
      {importError && (
        <div
          style={{
            backgroundColor: "#f8d7da",
            border: "1px solid #f5c6cb",
            borderRadius: "4px",
            color: "#721c24",
            padding: "12px 20px",
            marginBottom: 20,
          }}
        >
          Import Error: {importError}
        </div>
      )}

      {/* Search */}
      <div
        style={{
          marginBottom: 20,
          padding: 20,
          backgroundColor: "#f8f9fa",
          borderRadius: "8px",
          border: "1px solid #dee2e6",
        }}
      >
        <label style={{ display: "block", marginBottom: 5, color: "#666" }}>
          Search jobs by title, company, or location
        </label>
        <input
          type="text"
          placeholder="Start typing to search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: "10px 16px",
            width: "100%",
            maxWidth: "400px",
            borderRadius: "4px",
            border: "1px solid #ced4da",
            fontSize: "16px",
          }}
        />
      </div>

      {/* Job Table */}
      {error ? (
        <div
          style={{
            padding: "12px 20px",
            backgroundColor: "#f8d7da",
            border: "1px solid #f5c6cb",
            borderRadius: "4px",
            color: "#721c24",
          }}
        >
          Error loading jobs: {error.message}
        </div>
      ) : isLoading ? (
        <div
          style={{
            textAlign: "center",
            padding: "40px 0",
            color: "#666",
            borderRadius: "8px",
            border: "1px solid #dee2e6",
            backgroundColor: "#fff",
          }}
        >
          Loading jobs...
        </div>
      ) : (
        <div
          style={{
            backgroundColor: "#fff",
            borderRadius: "8px",
            border: "1px solid #dee2e6",
            overflow: "hidden",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ backgroundColor: "#f8f9fa" }}>
                <th style={{ padding: 12, textAlign: "left" }}>Title</th>
                <th style={{ padding: 12, textAlign: "left" }}>Company</th>
                <th style={{ padding: 12, textAlign: "left" }}>Location</th>
                <th style={{ padding: 12, textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {!data?.jobs?.length ? (
                <tr>
                  <td
                    colSpan="4"
                    style={{
                      padding: "40px 20px",
                      textAlign: "center",
                      color: "#666",
                    }}
                  >
                    {search
                      ? "No jobs found matching your search"
                      : "No jobs available. Click 'Import Jobs' to fetch new jobs."}
                  </td>
                </tr>
              ) : (
                data.jobs.map((job) => (
                  <tr key={job._id} style={{ borderBottom: "1px solid #dee2e6" }}>
                    <td style={{ padding: 12, fontWeight: 500 }}>{job.title}</td>
                    <td style={{ padding: 12 }}>{job.company || "Unknown"}</td>
                    <td style={{ padding: 12 }}>{job.location || "Remote"}</td>
                    <td style={{ padding: 12, textAlign: "center" }}>
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: "6px 12px",
                          backgroundColor: "#28a745",
                          color: "white",
                          borderRadius: "4px",
                          textDecoration: "none",
                        }}
                      >
                        View
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {data?.total > 0 && (
            <div
              style={{
                padding: 20,
                borderTop: "1px solid #dee2e6",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ color: "#666", fontSize: "14px" }}>
                Showing {Math.min((page - 1) * pageSize + 1, data.total)} -{" "}
                {Math.min(page * pageSize, data.total)} of {data.total} jobs
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{
                    padding: "8px 16px",
                    backgroundColor: page === 1 ? "#e9ecef" : "#007bff",
                    color: page === 1 ? "#666" : "white",
                    border: "none",
                    borderRadius: "4px",
                  }}
                >
                  Previous
                </button>
                <span
                  style={{
                    padding: "8px 16px",
                    backgroundColor: "#f8f9fa",
                    border: "1px solid #dee2e6",
                    borderRadius: "4px",
                  }}
                >
                  Page {page} of {Math.ceil(data.total / pageSize)}
                </span>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!data.hasMore}
                  style={{
                    padding: "8px 16px",
                    backgroundColor: !data.hasMore ? "#e9ecef" : "#007bff",
                    color: !data.hasMore ? "#666" : "white",
                    border: "none",
                    borderRadius: "4px",
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
