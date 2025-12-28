import React, { useState, useEffect } from "react";
import axios from "axios";

export default function AdminChecklistPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [jobType, setJobType] = useState("");
  const [steps, setSteps] = useState([
    { title: "", description: "", type: "info" },
  ]);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    const res = await axios.get("/api/checklist/templates");
    setTemplates(res.data);
  };

  const addStep = () =>
    setSteps([...steps, { title: "", description: "", type: "info" }]);

  const handleStepChange = (index: number, field: string, value: string) => {
    const updated = [...steps];
    (updated[index] as any)[field] = value;
    setSteps(updated);
  };

  const createTemplate = async () => {
    await axios.post("/api/checklist/templates", { name, jobType, steps });
    setName("");
    setJobType("");
    setSteps([{ title: "", description: "", type: "info" }]);
    loadTemplates();
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Checklist Templates</h1>

      <div className="bg-white p-4 rounded-xl shadow mb-6">
        <h2 className="text-lg font-semibold mb-3">Create New Template</h2>

        <input
          type="text"
          placeholder="Template Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border p-2 rounded w-full mb-2"
        />
        <input
          type="text"
          placeholder="Job Type (Repipe, Service, etc.)"
          value={jobType}
          onChange={(e) => setJobType(e.target.value)}
          className="border p-2 rounded w-full mb-4"
        />

        {steps.map((step, i) => (
          <div key={i} className="border rounded p-3 mb-2">
            <input
              type="text"
              placeholder="Step Title"
              value={step.title}
              onChange={(e) => handleStepChange(i, "title", e.target.value)}
              className="border p-2 rounded w-full mb-2"
            />
            <input
              type="text"
              placeholder="Description"
              value={step.description}
              onChange={(e) =>
                handleStepChange(i, "description", e.target.value)
              }
              className="border p-2 rounded w-full mb-2"
            />
            <select
              value={step.type}
              onChange={(e) => handleStepChange(i, "type", e.target.value)}
              className="border p-2 rounded w-full"
            >
              <option value="info">Info Only</option>
              <option value="sign">Sign</option>
              <option value="payment">Payment</option>
              <option value="upload">Upload</option>
            </select>
          </div>
        ))}
        <button
          onClick={addStep}
          className="px-3 py-1 bg-gray-200 rounded mr-3"
        >
          + Add Step
        </button>
        <button
          onClick={createTemplate}
          className="px-4 py-2 bg-indigo-600 text-white rounded"
        >
          Save Template
        </button>
      </div>

      <h2 className="text-lg font-semibold mb-3">Existing Templates</h2>
      <div className="space-y-3">
        {templates.map((t) => (
          <div key={t.id} className="bg-white shadow p-4 rounded-xl">
            <div className="font-semibold">{t.name}</div>
            <div className="text-sm text-gray-600">{t.jobType}</div>
            <div className="mt-2 text-sm text-gray-700">
              {t.steps.map((s: any, idx: number) => (
                <div key={idx}>• {s.title}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
