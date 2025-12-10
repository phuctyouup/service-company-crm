// apps/web/src/portal/CustomerDashboard.tsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { Customer, Task } from "./types";
import StepCard from "./components/StepCard";

type ViewType = "landing" | "project-details" | "documents-gateway" | "all-documents" | "photos" | "upload" | "messages" | "questions";

export function CustomerDashboard() {
  const [view, setView] = useState<ViewType>("landing");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadFiles, setUploadFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);
  const customerId = "cmhh11nzh0002p73jlmkdrfe2";

  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const response = await axios.get(`/portal/customer/${customerId}`);
        setCustomer(response.data);
      } catch (error) {
        console.error("Error fetching customer:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCustomerData();
  }, []);


  const handleStepClick = (step: Task) => {
    if (step.status === "completed" && step.documentType) {
      const doc = customer?.documents.find(d => d.type === step.documentType);
      if (doc) {
        window.open(`/api/documents/${doc.id}/download`, '_blank');
      }
    } else if (step.redirectUrl) {
      window.open(step.redirectUrl, '_blank');
    } else if (step.documentType) {
      setView("all-documents");
    }
  };

  const handleUpload = async () => {
    if (!uploadFiles?.length || !customer) return;
    setUploading(true);
    const formData = new FormData();
    Array.from(uploadFiles).forEach((file) => formData.append("document", file));
    formData.append("customerId", customer.id);
    try {
      await axios.post("/api/customers", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("Files uploaded successfully");
      setUploadFiles(null);
      const response = await axios.get(`/portal/customer/${customerId}`);
      setCustomer(response.data);
    } catch (err) {
      console.error("Upload error:", err);
      alert("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const Breadcrumb = () => {
    const paths: Record<ViewType, string[]> = {
      landing: ["Dashboard"],
      "project-details": ["Dashboard", "Project Details"],
      "documents-gateway": ["Dashboard", "Documents"],
      "all-documents": ["Dashboard", "Documents", "All Documents"],
      photos: ["Dashboard", "Documents", "Photo Album"],
      upload: ["Dashboard", "Documents", "Upload Center"],
      messages: ["Dashboard", "Messages"],
      questions: ["Dashboard", "Questions"],
    };
    const path = paths[view];

    return (
      <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
        {path.map((item, index) => (
          <React.Fragment key={index}>
            {index > 0 && <span className="text-gray-400">/</span>}
            <button
              onClick={() => {
                if (index === 0) setView("landing");
                else if (index === 1 && path[1] === "Documents") setView("documents-gateway");
              }}
              className={`transition-colors ${
                index === path.length - 1
                  ? "text-indigo-600 font-semibold"
                  : "hover:text-indigo-600"
              }`}
            >
              {item}
            </button>
          </React.Fragment>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Loading your portal...</p>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg">Failed to load customer data</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const activeOrder = (customer?.orders ?? []).find(
    o => o.status === "Active" || o.status === "active"
  );
  const steps = activeOrder?.tasks ?? [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-indigo-700">Simpex Customer Portal</h1>
              <p className="text-sm text-gray-600 mt-1">Welcome back, {customer.name}!</p>
              {view === "landing" && customer.workHistory?.address && (
                <p className="text-xs text-gray-500 mt-0.5">{customer.workHistory.address}</p>
              )}
            </div>
            <nav className="flex gap-2">
              <button
                onClick={() => setView("landing")}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  view === "landing"
                    ? "bg-indigo-600 text-white shadow-md"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setView("documents-gateway")}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  ["documents-gateway", "all-documents", "photos", "upload"].includes(view)
                    ? "bg-indigo-600 text-white shadow-md"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Documents
              </button>
              <button
                onClick={() => setView("messages")}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  view === "messages"
                    ? "bg-indigo-600 text-white shadow-md"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Messages
              </button>
              <button
                onClick={() => setView("questions")}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  view === "questions"
                    ? "bg-indigo-600 text-white shadow-md"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                FAQ
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <Breadcrumb />
        {/* ALL YOUR EXISTING VIEWS — UNCHANGED */}
        {view === "landing" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* ... your landing page cards ... */}
            <div className="bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 rounded-xl shadow-sm border-2 border-indigo-200 p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-gray-900 mb-2">Need Help?</h2>
                  <p className="text-gray-700 text-sm mb-4">
                    Chat with Betty, your dedicated project coordinator, or contact our support team.
                  </p>
                </div>
                <div className="text-4xl">Chat</div>
              </div>
              <div className="space-y-3 mt-4 pt-4 border-t border-indigo-200">
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-indigo-600 text-lg">Phone</span>
                  <span className="font-semibold text-gray-900">(949) 463-4694</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-indigo-600 text-lg">Email</span>
                  <span className="font-semibold text-gray-900">support@simpexrepipe.com</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-indigo-600 text-lg">Clock</span>
                  <span className="font-semibold text-gray-900">Mon-Fri: 8AM - 5PM</span>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* ... ALL OTHER VIEWS (project-details, documents, etc.) — unchanged ... */}
        {/* Replace ALL CustomEvent('openBetty') with direct popup */}
        {view === "messages" && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Messages</h2>
            <div className="text-center py-12">
              <div className="text-6xl mb-4">Chat</div>
              <p className="text-gray-500 text-lg mb-4">No messages yet</p>
              <p className="text-sm text-gray-400 mb-6">
                Chat history with Betty and our team will appear here
              </p>
              <button
                onClick={() => window.open("/betty-chat", "BettyChat", "width=460,height=780")}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Start a Conversation with Betty
              </button>
            </div>
          </div>
        )}
        {view === "questions" && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            {/* ... FAQ content ... */}
            <div className="mt-8 p-6 bg-indigo-50 rounded-lg border border-indigo-200">
              <h3 className="font-semibold text-gray-900 mb-2">Still have questions?</h3>
              <p className="text-sm text-gray-600 mb-4">
                Betty, your project coordinator, can answer specific questions about your project.
              </p>
              <button
                onClick={() => window.open("/betty-chat", "BettyChat", "width=460,height=780")}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
              >
                Ask Betty
              </button>
            </div>
          </div>
        )}
        {/* Keep all other views exactly as they were */}
      </main>
    </div>
  );
}

export default CustomerDashboard;


