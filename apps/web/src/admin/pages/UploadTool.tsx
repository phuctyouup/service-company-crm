import { useState } from "react";
import axios from "axios";

export default function UploadTool() {
  const [customerEmail, setCustomerEmail] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!files?.length) {
      alert("Please select at least one file");
      return;
    }
    if (!customerEmail) {
      alert("Please enter a customer email");
      return;
    }

    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("file", file)); // <-- matches Multer "file"
    formData.append("customerEmail", customerEmail);

    setUploading(true);

    try {
      await axios.post("http://localhost:3001/api/auth/login", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("✅ File(s) uploaded successfully!");
      setFiles(null);
      setCustomerEmail("");
    } catch (err: any) {
      console.error("Upload failed:", err.response?.data || err);
      alert("❌ Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ background: "white", padding: "24px", borderRadius: "12px", maxWidth: "500px", margin: "40px auto", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}>
      <h2 style={{ fontSize: "20px", fontWeight: 600, marginBottom: "16px" }}>Upload Documents for Customer</h2>

      <label style={{ display: "block", marginBottom: "8px" }}>Customer Email:</label>
      <input
        type="email"
        value={customerEmail}
        onChange={(e) => setCustomerEmail(e.target.value)}
        placeholder="customer@example.com"
        style={{ width: "100%", padding: "8px", marginBottom: "16px", borderRadius: "6px", border: "1px solid #ccc" }}
      />

      <label style={{ display: "block", marginBottom: "8px" }}>Select File(s):</label>
      <input
        type="file"
        multiple
        onChange={(e) => setFiles(e.target.files)}
        style={{ marginBottom: "16px" }}
      />

      <button
        onClick={handleUpload}
        disabled={uploading}
        style={{
          width: "100%",
          padding: "12px",
          background: "#10B981",
          color: "white",
          fontWeight: 600,
          borderRadius: "8px",
          border: "none",
          cursor: uploading ? "not-allowed" : "pointer",
        }}
      >
        {uploading ? "Uploading..." : "Upload"}
      </button>
    </div>
  );
}
