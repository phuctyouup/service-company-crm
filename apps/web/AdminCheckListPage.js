"use strict";
var __createBinding =
  (this && this.__createBinding) ||
  (Object.create
    ? function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        var desc = Object.getOwnPropertyDescriptor(m, k);
        if (
          !desc ||
          ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)
        ) {
          desc = {
            enumerable: true,
            get: function () {
              return m[k];
            },
          };
        }
        Object.defineProperty(o, k2, desc);
      }
    : function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        o[k2] = m[k];
      });
var __setModuleDefault =
  (this && this.__setModuleDefault) ||
  (Object.create
    ? function (o, v) {
        Object.defineProperty(o, "default", { enumerable: true, value: v });
      }
    : function (o, v) {
        o["default"] = v;
      });
var __importStar =
  (this && this.__importStar) ||
  (function () {
    var ownKeys = function (o) {
      ownKeys =
        Object.getOwnPropertyNames ||
        function (o) {
          var ar = [];
          for (var k in o)
            if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
          return ar;
        };
      return ownKeys(o);
    };
    return function (mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null)
        for (var k = ownKeys(mod), i = 0; i < k.length; i++)
          if (k[i] !== "default") __createBinding(result, mod, k[i]);
      __setModuleDefault(result, mod);
      return result;
    };
  })();
var __importDefault =
  (this && this.__importDefault) ||
  function (mod) {
    return mod && mod.__esModule ? mod : { default: mod };
  };
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AdminChecklistPage;
const react_1 = __importStar(require("react"));
const axios_1 = __importDefault(require("axios"));
function AdminChecklistPage() {
  const [templates, setTemplates] = (0, react_1.useState)([]);
  const [name, setName] = (0, react_1.useState)("");
  const [jobType, setJobType] = (0, react_1.useState)("");
  const [steps, setSteps] = (0, react_1.useState)([
    { title: "", description: "", type: "info" },
  ]);
  (0, react_1.useEffect)(() => {
    loadTemplates();
  }, []);
  const loadTemplates = async () => {
    const res = await axios_1.default.get("/api/checklist/templates");
    setTemplates(res.data);
  };
  const addStep = () =>
    setSteps([...steps, { title: "", description: "", type: "info" }]);
  const handleStepChange = (index, field, value) => {
    const updated = [...steps];
    updated[index][field] = value;
    setSteps(updated);
  };
  const createTemplate = async () => {
    await axios_1.default.post("/api/checklist/templates", {
      name,
      jobType,
      steps,
    });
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
              {t.steps.map((s, idx) => (
                <div key={idx}>• {s.title}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
