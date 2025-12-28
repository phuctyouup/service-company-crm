import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// UploadForm component
function UploadForm() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);
  const [customerEmail, setCustomerEmail] = useState("");

  const handleUpload = async () => {
    if (!files?.length) {
      alert("Please select files");
      return;
    }

    if (!customerEmail) {
      alert("Please enter customer email");
      return;
    }

    setUploading(true);

    const formData = new FormData();

    // ✅ FIXED: Use "file" (singular) to match backend
    Array.from(files).forEach((file) => formData.append("file", file));

    // ✅ Add customer email
    formData.append("customerEmail", customerEmail);

    try {
      const response = await axios.post(
        "/api/upload", // ✅ Use proxy
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      alert(`Success! ${response.data.message}`);
      setFiles(null);
      setCustomerEmail("");

      // Reset file input
      const fileInput = document.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      if (fileInput) fileInput.value = "";
    } catch (err: any) {
      console.error("Upload error:", err.response?.data || err);
      alert(`Upload failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      style={{
        background: "white",
        padding: "20px",
        borderRadius: "12px",
        marginBottom: "24px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
      }}
    >
      <h3 style={{ margin: "0 0 12px 0", fontSize: "18px", fontWeight: "600" }}>
        Train Betty (Upload Documents)
      </h3>

      <input
        type="email"
        placeholder="Customer Email"
        value={customerEmail}
        onChange={(e) => setCustomerEmail(e.target.value)}
        style={{
          width: "100%",
          padding: "8px 12px",
          marginBottom: "12px",
          border: "1px solid #E5E7EB",
          borderRadius: "6px",
        }}
      />

      <input
        type="file"
        multiple
        onChange={(e) => setFiles(e.target.files)}
        style={{ marginBottom: "12px" }}
      />

      <button
        onClick={handleUpload}
        disabled={uploading || !files || !customerEmail}
        style={{
          marginTop: "12px",
          padding: "10px 20px",
          background: uploading ? "#9CA3AF" : "#10B981",
          color: "white",
          borderRadius: "8px",
          cursor: uploading ? "not-allowed" : "pointer",
          border: "none",
          opacity: !files || !customerEmail ? 0.5 : 1,
        }}
      >
        {uploading ? "Uploading..." : "Upload & Train"}
      </button>
    </div>
  );
}

// CRM Dashboard interfaces
interface CRMStats {
  estimates: { repipe: number; service: number; total: number };
  jobs: { active: number; completed: number; total: number };
  followUps: { pending: number };
  lost: number;
  recent: { estimates: any[]; jobs: any[] };
}

// Helper Components
interface StatCardProps {
  title: string;
  value: number;
  icon: string;
  color: string;
  onClick?: () => void;
}

function StatCard({ title, value, icon, color, onClick }: StatCardProps) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "white",
        borderRadius: "12px",
        padding: "24px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
        cursor: onClick ? "pointer" : "default",
        transition: "transform 0.2s, box-shadow 0.2s",
      }}
      onMouseEnter={(e) =>
        onClick &&
        ((e.currentTarget.style.transform = "translateY(-4px)"),
        (e.currentTarget.style.boxShadow = "0 8px 16px rgba(0,0,0,0.1)"))
      }
      onMouseLeave={(e) =>
        onClick &&
        ((e.currentTarget.style.transform = "translateY(0)"),
        (e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.1)"))
      }
    >
      <div style={{ fontSize: "32px", marginBottom: "12px" }}>{icon}</div>
      <div
        style={{
          fontSize: "32px",
          fontWeight: "bold",
          color: "#111827",
          marginBottom: "4px",
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: "14px", color: "#6B7280", fontWeight: "500" }}>
        {title}
      </div>
    </div>
  );
}

interface FlowBoxProps {
  title: string;
  count: number;
  color: string;
  small?: boolean;
}

function FlowBox({ title, count, color, small }: FlowBoxProps) {
  return (
    <div
      style={{
        background: `${color}10`,
        border: `2px solid ${color}`,
        borderRadius: "12px",
        padding: small ? "16px" : "24px",
        textAlign: "center",
        minWidth: small ? "120px" : "180px",
      }}
    >
      <div
        style={{
          fontSize: small ? "24px" : "32px",
          fontWeight: "bold",
          color,
          marginBottom: "4px",
        }}
      >
        {count}
      </div>
      <div
        style={{
          fontSize: small ? "12px" : "14px",
          fontWeight: "600",
          color: "#374151",
        }}
      >
        {title}
      </div>
    </div>
  );
}

function Arrow({ direction = "right" }: { direction?: "right" | "down" }) {
  if (direction === "down")
    return (
      <div style={{ fontSize: "24px", textAlign: "center", margin: "8px 0" }}>
        ↓
      </div>
    );
  return <div style={{ fontSize: "32px", color: "#9CA3AF" }}>→</div>;
}

function StatusBadge({ status }: { status: string }) {
  const colors: any = {
    draft: { bg: "#F3F4F6", text: "#6B7280" },
    sent: { bg: "#DBEAFE", text: "#1E40AF" },
    approved: { bg: "#D1FAE5", text: "#065F46" },
    rejected: { bg: "#FEE2E2", text: "#991B1B" },
    converted: { bg: "#E0E7FF", text: "#3730A3" },
    lost: { bg: "#FEE2E2", text: "#991B1B" },
    pending: { bg: "#FEF3C7", text: "#92400E" },
    in_progress: { bg: "#DBEAFE", text: "#1E40AF" },
    completed: { bg: "#D1FAE5", text: "#065F46" },
    cancelled: { bg: "#F3F4F6", text: "#6B7280" },
  };
  const color = colors[status] || colors.draft;
  return (
    <span
      style={{
        fontSize: "11px",
        padding: "4px 8px",
        borderRadius: "6px",
        background: color.bg,
        color: color.text,
        fontWeight: "600",
        textTransform: "capitalize",
      }}
    >
      {status.replace("_", " ")}
    </span>
  );
}

// CRMDashboard component
export default function CRMDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<CRMStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      // ✅ FIXED: Use relative URL to go through Vite proxy
      const response = await axios.get("/api/crm/stats", {
        withCredentials: true });
      setStats(response.data);
    } catch (error) {
      console.error("Failed to load CRM stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          background: "#F9FAFB",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              border: "4px solid #E5E7EB",
              borderTopColor: "#3B82F6",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 16px",
            }}
          />
          <p style={{ color: "#6B7280" }}>Loading CRM...</p>
        </div>
      </div>
    );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(to bottom, #F9FAFB, #FFFFFF)",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "white",
          borderBottom: "1px solid #E5E7EB",
          padding: "20px 40px",
        }}
      >
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: "28px",
                fontWeight: "bold",
                color: "#111827",
              }}
            >
              CRM Dashboard
            </h1>
            <p
              style={{
                margin: "4px 0 0 0",
                color: "#6B7280",
                fontSize: "14px",
              }}
            >
              Estimates, Jobs & Follow-ups
            </p>
          </div>
          <div style={{ display: "flex", gap: "12px" }}>
            <button
              onClick={() => navigate("/admin/crm/estimates")}
              style={{
                background: "linear-gradient(135deg, #3B82F6, #2563EB)",
                color: "white",
                border: "none",
                padding: "12px 24px",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "14px",
              }}
            >
              View All Estimates
            </button>
            <button
              onClick={() => navigate("/admin/crm/jobs")}
              style={{
                background: "white",
                color: "#374151",
                border: "1px solid #E5E7EB",
                padding: "12px 24px",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "14px",
              }}
            >
              View All Jobs
            </button>
            <button
              onClick={() => navigate("/admin/dashboard")}
              style={{
                background: "white",
                color: "#6B7280",
                border: "1px solid #E5E7EB",
                padding: "12px 24px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              ← Back to Admin
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "40px" }}>
        {/* UploadForm at top */}
        <UploadForm />

        {/* Stats Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4,1fr)",
            gap: "24px",
            marginBottom: "40px",
          }}
        >
          <StatCard
            title="Repipe Estimates"
            value={stats?.estimates.repipe || 0}
            icon="🔧"
            color="#3B82F6"
            onClick={() => navigate("/admin/crm/estimates?type=repipe")}
          />
          <StatCard
            title="Service Estimates"
            value={stats?.estimates.service || 0}
            icon="⚙️"
            color="#8B5CF6"
            onClick={() => navigate("/admin/crm/estimates?type=service")}
          />
          <StatCard
            title="Active Jobs"
            value={stats?.jobs.active || 0}
            icon="📋"
            color="#10B981"
            onClick={() => navigate("/admin/crm/jobs?status=active")}
          />
          <StatCard
            title="Pending Follow-ups"
            value={stats?.followUps.pending || 0}
            icon="📞"
            color="#F59E0B"
            onClick={() => navigate("/admin/crm/followups")}
          />
        </div>

        {/* Flow Visualization */}
        <div
          style={{
            background: "white",
            borderRadius: "12px",
            padding: "32px",
            marginBottom: "32px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          }}
        >
          <h2
            style={{
              margin: "0 0 24px 0",
              fontSize: "20px",
              fontWeight: "600",
              color: "#111827",
            }}
          >
            CRM Flow
          </h2>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
            }}
          >
            <FlowBox
              title="Estimates"
              count={stats?.estimates.total || 0}
              color="#3B82F6"
            />
            <Arrow />
            <FlowBox
              title="Jobs"
              count={stats?.jobs.total || 0}
              color="#10B981"
            />
            <div
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <div style={{ textAlign: "center" }}>
                <Arrow direction="down" />
                <FlowBox
                  title="Follow-ups"
                  count={stats?.followUps.pending || 0}
                  color="#F59E0B"
                  small
                />
                <Arrow direction="down" />
                <FlowBox
                  title="Lost"
                  count={stats?.lost || 0}
                  color="#EF4444"
                  small
                />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "24px",
          }}
        >
          {/* Recent Estimates */}
          <div
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
          >
            <h3
              style={{
                margin: "0 0 20px 0",
                fontSize: "18px",
                fontWeight: "600",
                color: "#111827",
              }}
            >
              Recent Estimates
            </h3>
            {stats?.recent.estimates.length === 0 ? (
              <p
                style={{
                  color: "#9CA3AF",
                  textAlign: "center",
                  padding: "40px 0",
                }}
              >
                No estimates yet
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {stats?.recent.estimates.map((est: any) => (
                  <div
                    key={est.id}
                    style={{
                      padding: "16px",
                      background: "#F9FAFB",
                      borderRadius: "8px",
                      cursor: "pointer",
                      transition: "background 0.2s",
                    }}
                    onClick={() =>
                      navigate(`/admin/crm/estimatedetails?id=${est.id}`)
                    }
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#F3F4F6")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "#F9FAFB")
                    }
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "8px",
                      }}
                    >
                      <span style={{ fontWeight: "600", color: "#111827" }}>
                        {est.estimateNumber}
                      </span>
                      <StatusBadge status={est.status} />
                    </div>
                    <div style={{ fontSize: "14px", color: "#6B7280" }}>
                      {est.customer.name}
                    </div>
                    <div
                      style={{
                        fontSize: "13px",
                        color: "#9CA3AF",
                        marginTop: "4px",
                      }}
                    >
                      ${Number(est.amount).toLocaleString()} • {est.type}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Jobs */}
          <div
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
          >
            <h3
              style={{
                margin: "0 0 20px 0",
                fontSize: "18px",
                fontWeight: "600",
                color: "#111827",
              }}
            >
              Recent Jobs
            </h3>
            {stats?.recent.jobs.length === 0 ? (
              <p
                style={{
                  color: "#9CA3AF",
                  textAlign: "center",
                  padding: "40px 0",
                }}
              >
                No jobs yet
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {stats?.recent.jobs.map((job: any) => (
                  <div
                    key={job.id}
                    style={{
                      padding: "16px",
                      background: "#F9FAFB",
                      borderRadius: "8px",
                      cursor: "pointer",
                      transition: "background 0.2s",
                    }}
                    onClick={() => navigate(`/admin/crm/jobs/${job.id}`)}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#F3F4F6")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "#F9FAFB")
                    }
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "8px",
                      }}
                    >
                      <span style={{ fontWeight: "600", color: "#111827" }}>
                        {job.jobNumber}
                      </span>
                      <StatusBadge status={job.status} />
                    </div>
                    <div style={{ fontSize: "14px", color: "#6B7280" }}>
                      {job.customer.name}
                    </div>
                    <div
                      style={{
                        fontSize: "13px",
                        color: "#9CA3AF",
                        marginTop: "4px",
                      }}
                    >
                      ${Number(job.amount).toLocaleString()} • {job.type}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
