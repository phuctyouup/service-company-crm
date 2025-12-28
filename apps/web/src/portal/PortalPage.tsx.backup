import ChatWithBetty from "./components/ChatWithBetty";
import DocumentList from "./components/DocumentList";
import UploadForm from "./components/UploadForm";
import ContractSummary from "./components/ContractSummary";
import "./portal.css";

export default function PortalPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-800">Customer Portal</h1>
        <span className="text-sm text-gray-500">Welcome back!</span>
      </header>

      <main className="flex flex-1 p-6 gap-6">
        <section className="w-2/3 bg-white rounded-2xl shadow p-4 flex flex-col">
          <ChatWithBetty />
        </section>

        <aside className="w-1/3 flex flex-col gap-6">
          <div className="bg-white rounded-2xl shadow p-4">
            <UploadForm />
          </div>
          <div className="bg-white rounded-2xl shadow p-4 flex-1 overflow-auto">
            <DocumentList />
          </div>
          <div className="bg-white rounded-2xl shadow p-4">
            <ContractSummary />
          </div>
        </aside>
      </main>
    </div>
  );
}
