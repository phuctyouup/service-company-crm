import React, { useState, useEffect } from "react";
import {
  Search,
  FileText,
  Calendar,
  User,
  Phone,
  MapPin,
  ChevronRight,
} from "lucide-react";

export default function CustomerSearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const searchCustomers = async (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `/api/customers/search?q=${encodeURIComponent(query)}`
      );
      const data = await response.json();
      setSearchResults(data);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (searchQuery) searchCustomers(searchQuery);
    }, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const navigateToDocuments = (customerId) => {
    window.location.href = `/admin/customers/${customerId}/documents`;
  };

  const navigateToCalendar = () => {
    window.location.href = `/calendar`;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Customer Search
          </h1>
          <p className="text-gray-600">
            Search for a customer to manage their documents
          </p>
        </div>

        {/* Search Box */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, phone, email, or address..."
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-lg"
              autoFocus
            />
          </div>
          {loading && (
            <div className="mt-4 text-center text-gray-500">Searching...</div>
          )}
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="p-4 bg-gray-50 border-b">
              <h2 className="font-semibold text-gray-700">
                {searchResults.length}{" "}
                {searchResults.length === 1 ? "Result" : "Results"} Found
              </h2>
            </div>
            <div className="divide-y">
              {searchResults.map((customer) => (
                <div
                  key={customer.id}
                  className="p-6 hover:bg-gray-50 transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {/* Customer Name */}
                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {customer.name ||
                          `${customer.firstName} ${customer.lastName}`}
                      </h3>

                      {/* Contact Info */}
                      <div className="space-y-2 mb-4">
                        {customer.primaryPhone && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <Phone size={16} />
                            <span>{customer.primaryPhone}</span>
                            {customer.secondaryPhone && (
                              <span className="text-gray-400">
                                • {customer.secondaryPhone}
                              </span>
                            )}
                          </div>
                        )}

                        {customer.email && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <User size={16} />
                            <span>{customer.email}</span>
                          </div>
                        )}

                        {customer.serviceAddress && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin size={16} />
                            <span>
                              {customer.serviceAddress}
                              {customer.serviceCity &&
                                `, ${customer.serviceCity}, ${customer.serviceState}`}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Estimates & Jobs Summary */}
                      <div className="flex gap-4 text-sm">
                        {customer.estimates &&
                          customer.estimates.length > 0 && (
                            <div className="flex items-center gap-1">
                              <FileText size={14} className="text-indigo-600" />
                              <span className="font-medium">
                                {customer.estimates.length}
                              </span>
                              <span className="text-gray-600">
                                Estimate
                                {customer.estimates.length !== 1 ? "s" : ""}
                              </span>
                            </div>
                          )}
                        {customer.jobs && customer.jobs.length > 0 && (
                          <div className="flex items-center gap-1">
                            <Calendar size={14} className="text-green-600" />
                            <span className="font-medium">
                              {customer.jobs.length}
                            </span>
                            <span className="text-gray-600">
                              Job{customer.jobs.length !== 1 ? "s" : ""}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Recent Estimates */}
                      {customer.estimates && customer.estimates.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {customer.estimates.slice(0, 3).map((est) => (
                            <span
                              key={est.id}
                              className={`px-2 py-1 rounded text-xs font-medium ${
                                est.status === "converted"
                                  ? "bg-green-100 text-green-800"
                                  : est.status === "approved"
                                  ? "bg-blue-100 text-blue-800"
                                  : est.status === "lost"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {est.estimateNumber} • {est.type}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => navigateToDocuments(customer.id)}
                      className="ml-4 flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
                    >
                      <FileText size={18} />
                      View Documents
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && searchQuery.length >= 2 && searchResults.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <div className="text-gray-400 mb-4">
              <Search size={48} className="mx-auto" />
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No customers found
            </h3>
            <p className="text-gray-600">Try a different search term</p>
          </div>
        )}

        {/* Initial State */}
        {searchQuery.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <div className="text-indigo-600 mb-4">
              <Search size={48} className="mx-auto" />
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              Search for a customer
            </h3>
            <p className="text-gray-600">
              Start typing a name, phone number, email, or address
            </p>
          </div>
        )}

        {/* Quick Actions */}
        <div className="mt-6 flex gap-4">
          <button
            onClick={navigateToCalendar}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-white border-2 border-gray-300 text-gray-700 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition font-medium"
          >
            <Calendar size={20} />
            View Calendar
          </button>
          <button
            onClick={() => (window.location.href = "/admin/intake")}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-white border-2 border-gray-300 text-gray-700 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition font-medium"
          >
            <User size={20} />
            New Customer Intake
          </button>
        </div>
      </div>
    </div>
  );
}
