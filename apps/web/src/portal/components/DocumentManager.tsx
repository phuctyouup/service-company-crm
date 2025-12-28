import { useEffect, useState } from "react";
import axios from "axios";

interface Document {
  id: string;
  title: string;
  type: string;
  createdAt: string;
  fileUrl?: string;
}

export default function DocumentManager() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      // ✅ FIXED: Correct endpoint with /api prefix
      const response = await axios.get("/api/customers/documents", {
        withCredentials: true,
      });

      const data = Array.isArray(response.data) ? response.data : [];
      setDocs(data);
      setError(null);
    } catch (err: any) {
      console.error("Failed to load documents:", err);
      setError(err.response?.data?.error || "Failed to load documents");
      setDocs([]);
    } finally {
      setLoading(false);
    }
  };

  const download = async (id: string) => {
    try {
      // ✅ FIXED: Use parentheses, not template literals
      const res = await axios.get(`/api/documents/${id}/download`, {
        withCredentials: true,
      });

      if (res.data?.url) {
        window.open(res.data.url, "_blank");
      } else {
        alert("No download URL provided");
      }
    } catch (err: any) {
      console.error("Download failed:", err);
      alert(err.response?.data?.error || "Failed to get download link");
    }
  };

  const print = (id: string) => {
    // ✅ FIXED: Use parentheses, not template literals
    window.open(`/api/documents/${id}/download`, "_blank");
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        <p className="text-sm text-gray-500 mt-2">Loading documents...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-sm text-red-800">{error}</p>
        <button
          onClick={loadDocuments}
          className="text-sm text-red-600 hover:text-red-800 mt-2 font-medium"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">My Documents</h2>
      <ul className="divide-y divide-gray-200">
        {docs.length === 0 ? (
          <li className="py-4 text-sm text-gray-500">No documents found.</li>
        ) : (
          docs.map((d) => (
            <li key={d.id} className="py-3 flex justify-between items-center">
              <div>
                <div className="font-medium">{d.title}</div>
                <div className="text-sm text-gray-500">
                  {d.type} • {new Date(d.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => download(d.id)}
                  className="px-3 py-1 rounded border border-gray-300 text-sm hover:bg-gray-50 transition"
                >
                  Download
                </button>
                <button
                  onClick={() => print(d.id)}
                  className="px-3 py-1 rounded bg-gray-100 text-sm hover:bg-gray-200 transition"
                >
                  Print
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
