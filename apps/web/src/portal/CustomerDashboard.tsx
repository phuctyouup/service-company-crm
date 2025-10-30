import React, { useState } from "react";
import { BettyWidget } from "../components/BettyWidget";
import { DocumentManager } from "../components/DocumentManager";
import { MessagesPage } from "../components/MessagesPage";
import { QuestionsPage } from "../components/QuestionsPage";
import { StepCard } from "../components/StepCard";

interface Step {
  id: number;
  title: string;
  completed: boolean;
}

export const CustomerDashboard: React.FC = () => {
  const [view, setView] = useState<"dashboard" | "documents" | "messages" | "questions">("dashboard");

  const steps: Step[] = [
    { id: 1, title: "Sign Contract", completed: true },
    { id: 2, title: "Make Deposit", completed: true },
    { id: 3, title: "Upload Site Photos", completed: false },
    { id: 4, title: "Schedule Installation", completed: false },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white shadow-sm">
        <nav className="flex items-center justify-between px-6 py-4">
          <h1 className="text-2xl font-bold text-indigo-700">Customer Portal</h1>
          <div className="flex gap-4">
            <button
              onClick={() => setView("dashboard")}
              className={`px-3 py-1 rounded ${
                view === "dashboard" ? "bg-indigo-50 text-indigo-700" : "text-gray-600"
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setView("documents")}
              className={`px-3 py-1 rounded ${
                view === "documents" ? "bg-indigo-50 text-indigo-700" : "text-gray-600"
              }`}
            >
              Documents
            </button>
            <button
              onClick={() => setView("messages")}
              className={`px-3 py-1 rounded ${
                view === "messages" ? "bg-indigo-50 text-indigo-700" : "text-gray-600"
              }`}
            >
              Messages
            </button>
            <button
              onClick={() => setView("questions")}
              className={`px-3 py-1 rounded ${
                view === "questions" ? "bg-indigo-50 text-indigo-700" : "text-gray-600"
              }`}
            >
              Questions & Concerns
            </button>
          </div>
        </nav>
      </header>

      <main className="flex-1 p-6">
        {view === "dashboard" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 bg-white rounded-2xl shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Project Checklist</h2>
              <div className="space-y-3">
                {steps.map((s) => (
                  <StepCard key={s.id} step={s} />
                ))}
              </div>
            </section>

            <aside className="flex flex-col gap-6">
              <div className="bg-white rounded-2xl shadow p-4">
                <h3 className="font-semibold">Quick Info</h3>
                <p className="text-sm text-gray-600 mt-2">
                  Job Address: 18712 SkyPark Cir. Irvine
                </p>
                <p className="text-sm text-gray-600">Scheduled Crew: 2 techs</p>
              </div>

              <div className="bg-white rounded-2xl shadow p-4">
                <h3 className="font-semibold">Payments</h3>
                <p className="text-sm text-gray-600 mt-2">
                  Deposit: 10% • Progress: 80% • Final: 10%
                </p>
              </div>

              <div className="bg-white rounded-2xl shadow p-4">
                <h3 className="font-semibold">Documents</h3>
                <p className="text-sm text-gray-600 mt-2">
                  Contracts, receipts, warranties — all in Documents.
                </p>
              </div>
            </aside>
          </div>
        )}

        {view === "documents" && (
          <div className="bg-white rounded-2xl shadow p-6">
            <DocumentManager />
          </div>
        )}

        {view === "messages" && (
          <div className="bg-white rounded-2xl shadow p-6">
            <MessagesPage />
          </div>
        )}

        {view === "questions" && (
          <div className="bg-white rounded-2xl shadow p-6">
            <QuestionsPage />
          </div>
        )}
      </main>

      <BettyWidget />
    </div>
  );
};
