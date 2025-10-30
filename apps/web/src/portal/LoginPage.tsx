import React, { useState } from "react";
import axios from "axios";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post("/auth/login", { email, password }, { withCredentials: true });
      window.location.href = "/portal";
    } catch {
      setMessage("Invalid login.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleLogin} className="bg-white p-8 rounded-xl shadow w-96">
        <h2 className="text-xl font-semibold mb-4">Customer Portal Login</h2>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full border p-2 mb-3 rounded" />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full border p-2 mb-3 rounded" />
        <button className="w-full bg-indigo-600 text-white py-2 rounded">Login</button>
        <p className="text-sm mt-3 text-gray-600">{message}</p>
      </form>
    </div>
  );
}
