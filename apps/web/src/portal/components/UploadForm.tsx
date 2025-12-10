import { useState } from "react";
import axios from "axios";

export default function UploadForm() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!files?.length) return;
    setUploading(true);

    const formData = new FormData();

    // MUST MATCH BACKEND: upload.array("files")
    Array.from(files).forEach((file) => formData.append("files", file));

    // Your backend expects JSON strings
    const titles = Array.from(files).map((f) => f.name);
    const types = Array.from(files).map(() => "other");

    formData.append("documentTitles", JSON.stringify(titles));
    formData.append("documentTypes", JSON.stringify(types));

    // Full correct endpoint
    const customerId = "cmids64cj0000p7yzcq88i6v0";

    try {
      await axios.post(
        `http://localhost:3001/api/customers/${customerId}/documents`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      alert("✅ Files uploaded successfully");
    } catch (err) {
      console.error("Upload error:", err);
      alert("❌ Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <h3 className="text-md font-semibold mb-2">Upload Documents</h3>

      <input
        type="file"
        multiple
        onChange={(e) => setFiles(e.target.files)}
        className="w-full text-sm"
      />

      <button
        onClick={handleUpload}
        disabled={uploading}
        className="mt-2 w-full bg-green-600 text-white py-1.5 rounded hover:bg-green-700 disabled:opacity-50"
      >
        {uploading ? "Uploading..." : "Upload"}
      </button>
    </div>
  );
}
