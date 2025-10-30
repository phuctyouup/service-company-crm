import { useEffect, useState } from "react";
import axios from "axios";

interface Document {
  id: number;
  title: string;
  type: string;
}

export default function DocumentList() {
  const [docs, setDocs] = useState<Document[]>([]);

 useEffect(() => {
  axios.get("/portal/documents")
    .then((res) => {
      // Ensure we store an array, even if the API returns something else
      const data = Array.isArray(res.data) ? res.data : [];
      setDocs(data);
    })
    .catch((err) => {
      console.error("Error loading documents:", err);
      setDocs([]); // fallback to empty list
    });
}, []);


  return (
    <div>
      <h3 className="text-md font-semibold mb-2">My Documents</h3>
      <ul className="divide-y divide-gray-200">
        {docs.length === 0 ? (
          <li className="text-sm text-gray-500 py-2">No documents yet.</li>
        ) : (
          docs.map((d) => (
            <li key={d.id} className="py-2 text-sm">
              <strong>{d.title}</strong> <span className="text-gray-500">({d.type})</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
