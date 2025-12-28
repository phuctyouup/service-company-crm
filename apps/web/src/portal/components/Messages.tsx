// apps/web/src/portal/components/Messages.tsx
import React, { useEffect, useState } from "react";
import BettyFloatingWidget from "./BettyFloatingWidget";
import { Customer } from "../types";

interface ChatLog {
  id: string;
  message: string;
  sender: "user" | "betty";
  createdAt: string;
}

interface MessagesProps {
  customer: Customer | null;
}

export const Messages: React.FC<MessagesProps> = ({ customer }) => {
  const [logs, setLogs] = useState<ChatLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await fetch("/api/chat/logs");
        if (!res.ok) throw new Error("Failed to load chat logs");
        const data = await res.json();
        setLogs(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-semibold">Messages</h2>
      {loading ? (
        <p className="text-gray-500">Loading chat history...</p>
      ) : logs.length === 0 ? (
        <p className="text-gray-500">No previous messages found.</p>
      ) : (
        <div className="border rounded-lg bg-white shadow-sm divide-y">
          {logs.map((log) => (
            <div
              key={log.id}
              className={`p-3 ${
                log.sender === "user" ? "bg-gray-50" : "bg-blue-50"
              }`}
            >
              <p className="text-sm text-gray-700">{log.message}</p>
              <p className="text-xs text-gray-400 mt-1">
                {new Date(log.createdAt).toLocaleString()} • {log.sender}
              </p>
            </div>
          ))}
        </div>
      )}
      <div className="mt-6">
        <BettyFloatingWidget customer={customer} />
      </div>
    </div>
  );
};
