// apps/web/src/admin/pages/EstimatesPage.tsx (Updated)
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

interface Estimate {
  id: string;
  estimateNumber: string;
  type: string;
  title: string;
  amount: number;
  status: string;
  followUpCount: number;
  lastFollowUp: string | null;
  nextFollowUp: string | null;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  convertedToJob: {
    id: string;
    jobNumber: string;
    status: string;
  } | null;
}

export default function EstimatesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    status: searchParams.get("status") || "all",
    type: searchParams.get("type") || "all",
  });
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadEstimates();
  }, [filter]);

  const loadEstimates = async () => {
    try {
      const params: any = {};
      if (filter.status !== "all") params.status = filter.status;
      if (filter.type !== "all") params.type = filter.type;

      const response = await axios.get("/api/crm/estimates", { params });
      setEstimates(response.data);
    } catch (error) {
      console.error("Failed to load estimates:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
        }}
      >
        <div
          style={{
            width: "48px",
            height: "48px",
            border: "4px solid #E5E7EB",
            borderTopColor: "#3B82F6",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
          }}
        />
      </div>
    );
  }

  const activeEstimates = estimates.filter(
    (e) => !["converted", "lost"].includes(e.status)
  );
  const followUpNeeded = estimates.filter(
    (e) => e.status === "sent" && e.followUpCount === 0
  );
  const filteredEstimates = estimates;

  return (
    <div style={{ minHeight: "100vh", background: "#F9FAFB" }}>
      {/* Header */}
      <div
        style={{
          background: "white",
          borderBottom: "1px solid #E5E7EB",
          padding: "20px 40px",
        }}
      >
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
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
                Estimates
              </h1>
              <p
                style={{
                  margin: "4px 0 0 0",
                  color: "#6B7280",
                  fontSize: "14px",
                }}
              >
                {activeEstimates.length} active • {followUpNeeded.length} need
                follow-up
              </p>
            </div>
            <div style={{ display: "flex", gap: "12px" }}>
              <button
                onClick={() => setShowCreateModal(true)}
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
                + New Estimate
              </button>
              <button
                onClick={() => navigate("/admin/crm")}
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
                ← Back to CRM
              </button>
            </div>
          </div>

          {/* Filters */}
          <div style={{ display: "flex", gap: "12px" }}>
            <select
              value={filter.type}
              onChange={(e) => setFilter({ ...filter, type: e.target.value })}
              style={{
                padding: "8px 12px",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              <option value="all">All Types</option>
              <option value="repipe">Repipe</option>
              <option value="service">Service</option>
            </select>

            <select
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value })}
              style={{
                padding: "8px 12px",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="converted">Converted</option>
              <option value="lost">Lost</option>
            </select>
          </div>
        </div>
      </div>

      {/* Estimates Table */}
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "40px" }}>
        <div
          style={{
            background: "white",
            borderRadius: "12px",
            overflow: "hidden",
            boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "#F9FAFB",
                  borderBottom: "1px solid #E5E7EB",
                }}
              >
                <th
                  style={{
                    padding: "16px",
                    textAlign: "left",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#6B7280",
                    textTransform: "uppercase",
                  }}
                >
                  Estimate #
                </th>
                <th
                  style={{
                    padding: "16px",
                    textAlign: "left",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#6B7280",
                    textTransform: "uppercase",
                  }}
                >
                  Customer
                </th>
                <th
                  style={{
                    padding: "16px",
                    textAlign: "left",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#6B7280",
                    textTransform: "uppercase",
                  }}
                >
                  Type
                </th>
                <th
                  style={{
                    padding: "16px",
                    textAlign: "left",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#6B7280",
                    textTransform: "uppercase",
                  }}
                >
                  Amount
                </th>
                <th
                  style={{
                    padding: "16px",
                    textAlign: "left",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#6B7280",
                    textTransform: "uppercase",
                  }}
                >
                  Status
                </th>
                <th
                  style={{
                    padding: "16px",
                    textAlign: "left",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#6B7280",
                    textTransform: "uppercase",
                  }}
                >
                  Follow-ups
                </th>
                <th
                  style={{
                    padding: "16px",
                    textAlign: "left",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#6B7280",
                    textTransform: "uppercase",
                  }}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredEstimates.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: "60px",
                      textAlign: "center",
                      color: "#9CA3AF",
                    }}
                  >
                    No estimates found
                  </td>
                </tr>
              ) : (
                filteredEstimates.map((est) => (
                  <tr
                    key={est.id}
                    style={{
                      borderBottom: "1px solid #F3F4F6",
                      cursor: "pointer",
                    }}
                    onClick={() => navigate(`/admin/crm/estimates/${est.id}`)}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#F9FAFB")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "white")
                    }
                  >
                    <td style={{ padding: "16px" }}>
                      <div style={{ fontWeight: "600", color: "#111827" }}>
                        {est.estimateNumber}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#9CA3AF",
                          marginTop: "2px",
                        }}
                      >
                        {new Date(est.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td style={{ padding: "16px" }}>
                      <div style={{ color: "#111827" }}>
                        {est.customer.name}
                      </div>
                      <div style={{ fontSize: "12px", color: "#6B7280" }}>
                        {est.customer.email}
                      </div>
                    </td>
                    <td style={{ padding: "16px" }}>
                      <span
                        style={{
                          padding: "4px 12px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: "600",
                          background:
                            est.type === "repipe" ? "#DBEAFE" : "#E0E7FF",
                          color: est.type === "repipe" ? "#1E40AF" : "#3730A3",
                        }}
                      >
                        {est.type === "repipe" ? "🔧 Repipe" : "⚙️ Service"}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "16px",
                        fontWeight: "600",
                        color: "#111827",
                      }}
                    >
                      ${Number(est.amount).toLocaleString()}
                    </td>
                    <td style={{ padding: "16px" }}>
                      <StatusBadge status={est.status} />
                    </td>
                    <td style={{ padding: "16px" }}>
                      <div style={{ fontSize: "14px", color: "#111827" }}>
                        {est.followUpCount} calls
                      </div>
                      {est.nextFollowUp && (
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#F59E0B",
                            marginTop: "2px",
                          }}
                        >
                          Next:{" "}
                          {new Date(est.nextFollowUp).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td
                      style={{ padding: "16px" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() =>
                          navigate(`/admin/crm/estimates/${est.id}`)
                        }
                        style={{
                          background: "#3B82F6",
                          color: "white",
                          border: "none",
                          padding: "6px 16px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          cursor: "pointer",
                          fontWeight: "600",
                        }}
                      >
                        Manage →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <CreateEstimateModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            loadEstimates();
          }}
        />
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// Create Estimate Modal Component
interface CreateEstimateModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

function CreateEstimateModal({ onClose, onSuccess }: CreateEstimateModalProps) {
  const [customers, setCustomers] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    customerId: "",
    type: "repipe",
    title: "",
    description: "",
    amount: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const response = await axios.get("/api/admin/customers?limit=100");
      setCustomers(response.data.customers);
    } catch (error) {
      console.error("Failed to load customers:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post("/api/crm/estimates", {
        ...formData,
        amount: parseFloat(formData.amount),
      });
      alert("Estimate created successfully!");
      onSuccess();
    } catch (error) {
      alert("Failed to create estimate");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: "12px",
          padding: "32px",
          maxWidth: "500px",
          width: "90%",
          boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          style={{ margin: "0 0 24px 0", fontSize: "24px", fontWeight: "bold" }}
        >
          Create New Estimate
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              Customer
            </label>
            <select
              value={formData.customerId}
              onChange={(e) =>
                setFormData({ ...formData, customerId: e.target.value })
              }
              required
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                fontSize: "14px",
              }}
            >
              <option value="">Select customer...</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              Type
            </label>
            <select
              value={formData.type}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value })
              }
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                fontSize: "14px",
              }}
            >
              <option value="repipe">Repipe</option>
              <option value="service">Service</option>
            </select>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              required
              placeholder="e.g., Whole House Repipe"
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                fontSize: "14px",
              }}
            />
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              Amount ($)
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
              required
              placeholder="8500.00"
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                fontSize: "14px",
              }}
            />
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={3}
              placeholder="Details about the work..."
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                fontSize: "14px",
                fontFamily: "inherit",
                resize: "vertical",
              }}
            />
          </div>

          <div
            style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "10px 20px",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                background: "white",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "10px 20px",
                border: "none",
                borderRadius: "8px",
                background: "linear-gradient(135deg, #3B82F6, #2563EB)",
                color: "white",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "600",
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? "Creating..." : "Create Estimate"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: any = {
    draft: { bg: "#F3F4F6", text: "#6B7280" },
    sent: { bg: "#DBEAFE", text: "#1E40AF" },
    approved: { bg: "#D1FAE5", text: "#065F46" },
    rejected: { bg: "#FEE2E2", text: "#991B1B" },
    converted: { bg: "#E0E7FF", text: "#3730A3" },
    lost: { bg: "#FEE2E2", text: "#991B1B" },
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
      {status}
    </span>
  );
}
