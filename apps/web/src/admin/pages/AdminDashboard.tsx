// apps/web/src/admin/pages/AdminDashboard.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FileText } from "lucide-react";

interface DashboardStats {
  totalCustomers: number;
  totalDocuments: number;
  totalOrders: number;
  totalChecklists: number;
}

interface RecentCustomer {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface RecentDocument {
  id: string;
  title: string;
  uploadedAt: string;
  customer: { name: string };
}

interface ActiveOrder {
  id: string;
  status: string;
  createdAt: string;
  customer: { name: string };
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentCustomers, setRecentCustomers] = useState<RecentCustomer[]>([]);
  const [recentDocuments, setRecentDocuments] = useState<RecentDocument[]>([]);
  const [activeOrders, setActiveOrders] = useState<ActiveOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await axios.get("/api/admin/stats");
      setStats(response.data.stats);
      setRecentCustomers(response.data.recentCustomers);
      setRecentDocuments(response.data.recentDocuments);
      setActiveOrders(response.data.activeOrders);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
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
          background: "#F9FAFB",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              border: "4px solid #E5E7EB",
              borderTopColor: "#6366F1",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 16px",
            }}
          />
          <p style={{ color: "#6B7280" }}>Loading dashboard...</p>
        </div>
      </div>
    );
  }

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
              Admin Dashboard
            </h1>
            <p
              style={{
                margin: "4px 0 0 0",
                color: "#6B7280",
                fontSize: "14px",
              }}
            >
              Welcome back! Here's what's happening.
            </p>
          </div>
          <div style={{ display: "flex", gap: "12px" }}>
            <button
              onClick={() => navigate("/admin/intake")}
              style={{
                background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                color: "white",
                border: "none",
                padding: "12px 24px",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "14px",
                boxShadow: "0 4px 12px rgba(99, 102, 241, 0.3)",
              }}
            >
              + New Customer
            </button>
            <button
              onClick={() => navigate("/admin/checklists")}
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
              Checklists
            </button>
            <button
              onClick={() => navigate("/admin/customers/search")}
              className="flex items-center gap-2 px-6 py-4 bg-white                 border-2 border-gray-300 rounded-lg hover:border-indigo-500"
            >
              <FileText size={20} />
              <div>
                <div className="font-semibold">Customer Documents</div>
                <div className="text-sm text-gray-600">
                  Upload & manage files
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "40px" }}>
        {/* Stats Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "24px",
            marginBottom: "40px",
          }}
        >
          <StatCard
            title="Total Customers"
            value={stats?.totalCustomers || 0}
            icon="👥"
            color="#6366F1"
          />
          <StatCard
            title="Documents"
            value={stats?.totalDocuments || 0}
            icon="📄"
            color="#8B5CF6"
          />
          <StatCard
            title="Active Orders"
            value={stats?.totalOrders || 0}
            icon="📦"
            color="#EC4899"
          />
          <StatCard
            title="Checklists"
            value={stats?.totalChecklists || 0}
            icon="✓"
            color="#10B981"
          />
        </div>

        {/* Content Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr",
            gap: "24px",
          }}
        >
          {/* Recent Customers */}
          <div
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            }}
          >
            <h2
              style={{
                margin: "0 0 20px 0",
                fontSize: "18px",
                fontWeight: "600",
                color: "#111827",
              }}
            >
              Recent Customers
            </h2>
            {recentCustomers.length === 0 ? (
              <p
                style={{
                  color: "#9CA3AF",
                  textAlign: "center",
                  padding: "40px 0",
                }}
              >
                No customers yet
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {recentCustomers.map((customer) => (
                  <div
                    key={customer.id}
                    style={{
                      padding: "16px",
                      background: "#F9FAFB",
                      borderRadius: "8px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#F3F4F6")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "#F9FAFB")
                    }
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: "600",
                          color: "#111827",
                          marginBottom: "4px",
                        }}
                      >
                        {customer.name}
                      </div>
                      <div style={{ fontSize: "13px", color: "#6B7280" }}>
                        {customer.email}
                      </div>
                    </div>
                    <div style={{ fontSize: "12px", color: "#9CA3AF" }}>
                      {new Date(customer.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "24px" }}
          >
            {/* Recent Documents */}
            <div
              style={{
                background: "white",
                borderRadius: "12px",
                padding: "20px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              }}
            >
              <h3
                style={{
                  margin: "0 0 16px 0",
                  fontSize: "16px",
                  fontWeight: "600",
                  color: "#111827",
                }}
              >
                Recent Documents
              </h3>
              {recentDocuments.length === 0 ? (
                <p
                  style={{
                    color: "#9CA3AF",
                    fontSize: "13px",
                    textAlign: "center",
                  }}
                >
                  No documents
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  {recentDocuments.slice(0, 3).map((doc) => (
                    <div
                      key={doc.id}
                      style={{
                        paddingBottom: "12px",
                        borderBottom: "1px solid #F3F4F6",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: "500",
                          color: "#111827",
                          marginBottom: "2px",
                        }}
                      >
                        {doc.title}
                      </div>
                      <div style={{ fontSize: "12px", color: "#9CA3AF" }}>
                        {doc.customer.name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Orders */}
            <div
              style={{
                background: "white",
                borderRadius: "12px",
                padding: "20px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              }}
            >
              <h3
                style={{
                  margin: "0 0 16px 0",
                  fontSize: "16px",
                  fontWeight: "600",
                  color: "#111827",
                }}
              >
                Active Orders
              </h3>
              {activeOrders.length === 0 ? (
                <p
                  style={{
                    color: "#9CA3AF",
                    fontSize: "13px",
                    textAlign: "center",
                  }}
                >
                  No active orders
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  {activeOrders.slice(0, 3).map((order) => (
                    <div
                      key={order.id}
                      style={{
                        paddingBottom: "12px",
                        borderBottom: "1px solid #F3F4F6",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: "500",
                          color: "#111827",
                          marginBottom: "2px",
                        }}
                      >
                        {order.customer.name}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "11px",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            background:
                              order.status === "in-progress"
                                ? "#DBEAFE"
                                : "#FEF3C7",
                            color:
                              order.status === "in-progress"
                                ? "#1E40AF"
                                : "#92400E",
                          }}
                        >
                          {order.status}
                        </span>
                        <span style={{ fontSize: "12px", color: "#9CA3AF" }}>
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  icon: string;
  color: string;
}

function StatCard({ title, value, icon, color }: StatCardProps) {
  return (
    <div
      style={{
        background: "white",
        borderRadius: "12px",
        padding: "24px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
        transition: "transform 0.2s, box-shadow 0.2s",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.boxShadow = "0 8px 16px rgba(0,0,0,0.1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.1)";
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "12px",
        }}
      >
        <span style={{ fontSize: "32px" }}>{icon}</span>
        <div
          style={{
            width: "40px",
            height: "40px",
            borderRadius: "8px",
            background: `${color}15`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: color,
            }}
          />
        </div>
      </div>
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
