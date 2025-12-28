import { useEffect, useState } from "react";
import axios from "axios";

interface Document {
  id: string; // ✅ Usually string with Prisma cuid
  title: string;
  type: string;
  fileUrl?: string; // ✅ Add if you want download links
  createdAt?: string;
}

export default function DocumentList() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      setError(null);

      // ✅ FIXED: Correct endpoint with credentials
      const response = await axios.get("/api/customers/documents", {
        withCredentials: true, // ✅ Send auth cookies
      });

      // Ensure we store an array
      const data = Array.isArray(response.data) ? response.data : [];
      setDocs(data);
    } catch (err: any) {
      console.error("Error loading documents:", err);
      setError(err.response?.data?.error || "Failed to load documents");
      setDocs([]); // fallback to empty list
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-4">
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
      <h3 className="text-md font-semibold mb-2">My Documents</h3>
      <ul className="divide-y divide-gray-200">
        {docs.length === 0 ? (
          <li className="text-sm text-gray-500 py-2">No documents yet.</li>
        ) : (
          docs.map((d) => (
            <li key={d.id} className="py-2 flex items-center justify-between">
              <div>
                <strong className="text-sm">{d.title}</strong>
                <span className="text-xs text-gray-500 ml-2">({d.type})</span>
              </div>
              {d.fileUrl && (
                <a
                  href={d.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                  Download
                />
              )}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
