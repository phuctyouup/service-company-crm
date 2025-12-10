import { useEffect, useState } from "react";
import axios from "axios";

export default function DocumentManager() {
  const [docs, setDocs] = useState<any[]>([]);

  useEffect(() => {
    axios.get("/portal/documents").then((res) => {
      const data = Array.isArray(res.data) ? res.data : [];
      setDocs(data);
    }).catch(() => setDocs([]));
  }, []);

  const download = async (id: number) => {
    try {
      const res = await axios.get(`/api/documents/${id}/download`);
      if (res.data?.url) window.open(res.data.url, "_blank");
    } catch (err) {
      alert("Failed to get download link");
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">My Documents</h2>
      <ul className="divide-y">
        {docs.length === 0 ? (
          <li className="py-4 text-sm text-gray-500">No documents found.</li>
        ) : (
          docs.map((d) => (
            <li key={d.id} className="py-3 flex justify-between items-center">
              <div>
                <div className="font-medium">{d.title}</div>
                <div className="text-sm text-gray-500">{d.type} • {d.createdAt}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => download(d.id)} className="px-3 py-1 rounded border text-sm">Download</button>
                <button onClick={() => window.open(`/api/documents/${d.id}/download`)} className="px-3 py-1 rounded bg-gray-100 text-sm">Print</button>
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
