import { useState } from "react";
import axios from "axios";

export default function UploadForm() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!files?.length) return;
    setUploading(true);
    const formData = new FormData();

    Array.from(files).forEach((file) => formData.append("document", file));
    formData.append("name", "Test Customer");

    try {
      await axios.post("/api/customers", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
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
