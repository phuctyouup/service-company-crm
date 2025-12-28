// apps/web/src/portal/components/QuestionsPage.tsx
import React, { useState } from "react";
import "../portal.css"; // ← global styles (buttons, cards, etc.)

// -------------------------------------------------
// 1. Types (you can move these to a shared file later)
// -------------------------------------------------
interface FAQ {
  id: string;
  question: string;
  answer: string;
  tags?: string[];
}

// -------------------------------------------------
// 2. Mock data – replace with real API later
// -------------------------------------------------
const mockFAQs: FAQ[] = [
  {
    id: "1",
    question: "How do I reset my password?",
    answer:
      "Click “Forgot Password” on the login page and follow the email instructions.",
    tags: ["login", "security"],
  },
  {
    id: "2",
    question: "Where can I upload my contract?",
    answer: "Use the **Upload** button in the Document Manager.",
    tags: ["documents", "upload"],
  },
];

// -------------------------------------------------
// 3. Component
// -------------------------------------------------
export function QuestionsPage() {
  const [faqs, setFaqs] = useState<FAQ[]>(mockFAQs);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) return;

    const newFAQ: FAQ = {
      id: String(Date.now()),
      question: question.trim(),
      answer: answer.trim(),
      tags: [],
    };
    setFaqs((prev) => [...prev, newFAQ]);
    setQuestion("");
    setAnswer("");
  };

  const handleDelete = (id: string) => {
    setFaqs((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* ---------- Header ---------- */}
      <h1 className="text-3xl font-bold mb-2">FAQ for Betty</h1>
      <p className="text-gray-600 mb-6">
        Add the questions customers ask most often. Betty will learn from them.
      </p>

      {/* ---------- Add Form ---------- */}
      <form onSubmit={handleAdd} className="mb-8 p-4 bg-gray-50 rounded-lg">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">Question</label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. How do I change my email?"
              className="w-full p-2 border rounded"
              required
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Answer</label>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Clear, concise answer..."
              rows={2}
              className="w-full p-2 border rounded"
              required
            />
          </div>
        </div>
        <button
          type="submit"
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Add FAQ
        </button>
      </form>

      {/* ---------- FAQ List ---------- */}
      <div className="space-y-4">
        {faqs.length === 0 ? (
          <p className="text-gray-500">No FAQs yet – add one above!</p>
        ) : (
          faqs.map((faq) => (
            <div
              key={faq.id}
              className="p-4 border rounded-lg bg-white shadow-sm flex justify-between items-start"
            >
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{faq.question}</h3>
                <p className="text-gray-700 mt-1">{faq.answer}</p>
                {faq.tags && faq.tags.length > 0 && (
                  <div className="mt-2 flex gap-1 flex-wrap">
                    {faq.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 text-xs bg-gray-200 rounded-full"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={() => handleDelete(faq.id)}
                className="ml-4 text-red-600 hover:text-red-800"
                title="Delete"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
