import React, { useState, useEffect } from "react";
import {
  Upload,
  Download,
  Trash2,
  FileText,
  File,
  Image,
  FileCheck,
  AlertCircle,
  ArrowLeft,
  Edit2,
  X,
} from "lucide-react";

// Props interface for when used as component
interface DocumentsPageProps {
  customerId?: string;
  onBack?: () => void;
}

export default function DocumentsPage({
  customerId: propCustomerId,
  onBack,
}: DocumentsPageProps = {}) {
  // Get customerId from props or URL
  const customerId =
    propCustomerId || window.location.pathname.split("/").pop();
  const navigate = onBack || (() => window.history.back());

  const [customer, setCustomer] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [fileMetadata, setFileMetadata] = useState([]);
  const [alert, setAlert] = useState(null);
  const [editingDoc, setEditingDoc] = useState(null);

  useEffect(() => {
    if (customerId) {
      fetchCustomer();
      fetchDocuments();
    }
  }, [customerId]);

  const fetchCustomer = async () => {
    try {
      const response = await fetch(`/api/customers/${customerId}`);
      const data = await response.json();
      setCustomer(data);
    } catch (error) {
      console.error("Failed to load customer:", error);
    }
  };

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/customers/${customerId}/documents`);
      const data = await response.json();
      setDocuments(data);
    } catch (error) {
      console.error("Failed to load documents:", error);
      setAlert({ type: "error", message: "Failed to load documents" });
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(files);

    // Initialize metadata for each file
    const metadata = files.map((file) => ({
      title: file.name.replace(/\.[^/.]+$/, ""),
      type: getDocumentTypeFromFilename(file.name),
    }));
    setFileMetadata(metadata);
  };

  const getDocumentTypeFromFilename = (filename) => {
    const lower = filename.toLowerCase();
    if (lower.includes("contract")) return "contract";
    if (lower.includes("receipt") || lower.includes("invoice"))
      return "receipt";
    if (lower.includes("agreement")) return "agreement";
    if (lower.includes("photo") || lower.includes("image")) return "photo";
    if (lower.includes("work") || lower.includes("order")) return "work_order";
    return "other";
  };

  const updateFileMetadata = (index, field, value) => {
    const updated = [...fileMetadata];
    updated[index][field] = value;
    setFileMetadata(updated);
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;

    setUploading(true);
    setAlert(null);

    try {
      const formData = new FormData();

      selectedFiles.forEach((file) => {
        formData.append("files", file);
      });

      formData.append(
        "documentTypes",
        JSON.stringify(fileMetadata.map((m) => m.type))
      );
      formData.append(
        "documentTitles",
        JSON.stringify(fileMetadata.map((m) => m.title))
      );

      const response = await fetch(`/api/customers/${customerId}/documents`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");

      const result = await response.json();

      setAlert({
        type: "success",
        message: `Successfully uploaded ${result.count} document(s)`,
      });

      // Reset form
      setSelectedFiles([]);
      setFileMetadata([]);

      // Refresh documents list
      fetchDocuments();
    } catch (error) {
      console.error("Upload error:", error);
      setAlert({
        type: "error",
        message: "Failed to upload documents",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (documentId, title) => {
    try {
      const response = await fetch(
        `/api/customers/${customerId}/documents/${documentId}/download`
      );
      const data = await response.json();

      // Open URL in new tab
      window.open(data.url, "_blank");
    } catch (error) {
      console.error("Download error:", error);
      setAlert({
        type: "error",
        message: "Failed to download document",
      });
    }
  };

  const handleDelete = async (documentId, title) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      const response = await fetch(
        `/api/customers/${customerId}/documents/${documentId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) throw new Error("Delete failed");

      setAlert({
        type: "success",
        message: "Document deleted successfully",
      });

      fetchDocuments();
    } catch (error) {
      console.error("Delete error:", error);
      setAlert({
        type: "error",
        message: "Failed to delete document",
      });
    }
  };

  const handleUpdateDocument = async (documentId) => {
    try {
      const response = await fetch(
        `/api/customers/${customerId}/documents/${documentId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editingDoc),
        }
      );

      if (!response.ok) throw new Error("Update failed");

      setAlert({
        type: "success",
        message: "Document updated successfully",
      });

      setEditingDoc(null);
      fetchDocuments();
    } catch (error) {
      console.error("Update error:", error);
      setAlert({
        type: "error",
        message: "Failed to update document",
      });
    }
  };

  const getFileIcon = (mimeType, type) => {
    if (mimeType?.startsWith("image/"))
      return <Image size={20} className="text-purple-600" />;
    if (type === "contract" || type === "agreement")
      return <FileCheck size={20} className="text-blue-600" />;
    if (type === "receipt")
      return <FileText size={20} className="text-green-600" />;
    return <File size={20} className="text-gray-600" />;
  };

  const getTypeColor = (type) => {
    const colors = {
      contract: "bg-blue-100 text-blue-800",
      receipt: "bg-green-100 text-green-800",
      agreement: "bg-purple-100 text-purple-800",
      photo: "bg-pink-100 text-pink-800",
      work_order: "bg-orange-100 text-orange-800",
      other: "bg-gray-100 text-gray-800",
    };
    return colors[type] || colors.other;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <button
            onClick={navigate}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-4"
          >
            <ArrowLeft size={20} />
            Back
          </button>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">
                Customer Documents
              </h1>
              {customer && (
                <p className="text-gray-600 mt-1">
                  {customer.name} •{" "}
                  {customer.serviceAddress || "No address on file"}
                </p>
              )}
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Total Documents</div>
              <div className="text-3xl font-bold text-indigo-600">
                {documents.length}
              </div>
            </div>
          </div>
        </div>

        {/* Alert */}
        {alert && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              alert.type === "success"
                ? "bg-green-50 text-green-800 border border-green-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {alert.type === "error" && <AlertCircle size={20} />}
              <span>{alert.message}</span>
            </div>
          </div>
        )}

        {/* Upload Section */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Upload Documents
          </h2>

          <div
            onClick={() => document.getElementById("file-input").click()}
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition mb-4"
          >
            <input
              id="file-input"
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Upload className="mx-auto mb-2 text-indigo-600" size={40} />
            <div className="text-gray-700 font-medium">
              Click to upload documents
            </div>
            <div className="text-gray-500 text-sm mt-1">
              PDF, DOC, DOCX, JPG, PNG, TXT
            </div>
          </div>

          {selectedFiles.length > 0 && (
            <div className="space-y-3 mb-4">
              {selectedFiles.map((file, index) => (
                <div key={index} className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <strong>{file.name}</strong>
                      <span className="text-gray-500 ml-2">
                        ({(file.size / 1024).toFixed(2)} KB)
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedFiles(
                          selectedFiles.filter((_, i) => i !== index)
                        );
                        setFileMetadata(
                          fileMetadata.filter((_, i) => i !== index)
                        );
                      }}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        value={fileMetadata[index]?.title || ""}
                        onChange={(e) =>
                          updateFileMetadata(index, "title", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Type
                      </label>
                      <select
                        value={fileMetadata[index]?.type || "other"}
                        onChange={(e) =>
                          updateFileMetadata(index, "type", e.target.value)
                        }
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="contract">Contract</option>
                        <option value="receipt">Receipt/Invoice</option>
                        <option value="agreement">Agreement</option>
                        <option value="photo">Photo</option>
                        <option value="work_order">Work Order</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedFiles.length > 0 && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium disabled:opacity-50"
            >
              {uploading
                ? "Uploading..."
                : `Upload ${selectedFiles.length} Document(s)`}
            </button>
          )}
        </div>

        {/* Documents List */}
        <div className="bg-white rounded-lg shadow-sm">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold text-gray-800">Documents</h2>
          </div>

          {loading ? (
            <div className="p-8 text-center text-gray-500">
              Loading documents...
            </div>
          ) : documents.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No documents uploaded yet
            </div>
          ) : (
            <div className="divide-y">
              {documents.map((doc) => (
                <div key={doc.id} className="p-4 hover:bg-gray-50 transition">
                  {editingDoc?.id === doc.id ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Title
                          </label>
                          <input
                            type="text"
                            value={editingDoc.title}
                            onChange={(e) =>
                              setEditingDoc({
                                ...editingDoc,
                                title: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Type
                          </label>
                          <select
                            value={editingDoc.type}
                            onChange={(e) =>
                              setEditingDoc({
                                ...editingDoc,
                                type: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="contract">Contract</option>
                            <option value="receipt">Receipt/Invoice</option>
                            <option value="agreement">Agreement</option>
                            <option value="photo">Photo</option>
                            <option value="work_order">Work Order</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateDocument(doc.id)}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingDoc(null)}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        {getFileIcon(doc.mimeType, doc.type)}
                        <div className="flex-1">
                          <div className="font-semibold text-gray-900">
                            {doc.title}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-gray-600 mt-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium ${getTypeColor(
                                doc.type
                              )}`}
                            >
                              {doc.type?.replace("_", " ")}
                            </span>
                            <span>
                              {new Date(doc.uploadedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditingDoc(doc)}
                          className="p-2 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                          title="Edit"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => handleDownload(doc.id, doc.title)}
                          className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Download"
                        >
                          <Download size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(doc.id, doc.title)}
                          className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
