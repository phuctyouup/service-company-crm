import React, { useState, useEffect } from "react";
import {
  Search,
  CheckCircle,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Users,
} from "lucide-react";

export default function CustomerIntakeWizard() {
  const [step, setStep] = useState(0);
  const [estimateType, setEstimateType] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isNewCustomer, setIsNewCustomer] = useState(false);

  // Customer data
  const [customerData, setCustomerData] = useState({
    firstName: "",
    lastName: "",
    primaryPhone: "",
    secondaryPhone: "",
    email: "",
    preferredContact: "phone",
    serviceAddress: "",
    serviceCity: "",
    serviceState: "",
    serviceZip: "",
    billingAddress: "",
    billingCity: "",
    billingState: "",
    billingZip: "",
    billingSameAsService: true,
    isGated: false,
    gateType: "",
    gateInstructions: "",
    referralSource: "",
  });

  // Estimate data
  const [estimateData, setEstimateData] = useState({
    // Repipe fields
    bedrooms: "",
    bathrooms: "",
    stories: "1",
    yearBuilt: "",
    hasLeak: false,
    hasWaterFiltration: false,
    // Service fields
    serviceDescription: "",
    // Common
    initialRequest: "",
    scheduledDate: "",
    scheduledTime: "",
    assignedTo: "",
    assignedToId: "",
  });

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  // Load staff on mount
  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    try {
      const response = await fetch("/api/crm/staff");
      const data = await response.json();
      setStaff(data);
    } catch (error) {
      console.error("Failed to load staff:", error);
    }
  };

  const searchCustomers = async (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await fetch(
        `/api/customers/search?q=${encodeURIComponent(query)}`
      );
      const data = await response.json();
      setSearchResults(data);
    } catch (error) {
      console.error("Search error:", error);
    }
  };

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (searchQuery) searchCustomers(searchQuery);
    }, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const selectCustomer = (customer) => {
    setSelectedCustomer(customer);
    setCustomerData({
      firstName: customer.firstName || "",
      lastName: customer.lastName || "",
      primaryPhone: customer.primaryPhone || "",
      secondaryPhone: customer.secondaryPhone || "",
      email: customer.email || "",
      preferredContact: customer.preferredContact || "phone",
      serviceAddress: customer.serviceAddress || "",
      serviceCity: customer.serviceCity || "",
      serviceState: customer.serviceState || "",
      serviceZip: customer.serviceZip || "",
      billingAddress: customer.billingAddress || "",
      billingCity: customer.billingCity || "",
      billingState: customer.billingState || "",
      billingZip: customer.billingZip || "",
      billingSameAsService: customer.billingSameAsService ?? true,
      isGated: customer.isGated || false,
      gateType: customer.gateType || "",
      gateInstructions: customer.gateInstructions || "",
      referralSource: customer.referralSource || "",
    });
    setSearchResults([]);
    setStep(2); // Skip to estimate type if existing customer
  };

  const handleBillingSameChange = (checked) => {
    setCustomerData((prev) => {
      if (checked) {
        return {
          ...prev,
          billingSameAsService: true,
          billingAddress: prev.serviceAddress,
          billingCity: prev.serviceCity,
          billingState: prev.serviceState,
          billingZip: prev.serviceZip,
        };
      } else {
        return {
          ...prev,
          billingSameAsService: false,
          billingAddress: "",
          billingCity: "",
          billingState: "",
          billingZip: "",
        };
      }
    });
  };

  const handleSubmit = async () => {
    setLoading(true);
    setAlert(null);

    try {
      let customerId = selectedCustomer?.id;

      // Create new customer if needed
      if (isNewCustomer) {
        const customerResponse = await fetch("/api/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: `${customerData.firstName} ${customerData.lastName}`,
            ...customerData,
          }),
        });

        if (!customerResponse.ok) throw new Error("Failed to create customer");
        const customerResult = await customerResponse.json();
        customerId = customerResult.id;
      }

      // Create estimate
      const estimatePayload = {
        customerId,
        type: estimateType,
        title:
          estimateType === "repipe" ? "Repipe Estimate" : "Service Estimate",
        description: estimateData.initialRequest,
        ...(estimateType === "repipe"
          ? {
              bedrooms: parseInt(estimateData.bedrooms) || null,
              bathrooms: parseInt(estimateData.bathrooms) || null,
              stories: parseInt(estimateData.stories) || 1,
              yearBuilt: parseInt(estimateData.yearBuilt) || null,
              hasLeak: estimateData.hasLeak,
              hasWaterFiltration: estimateData.hasWaterFiltration,
            }
          : {
              serviceDescription: estimateData.serviceDescription,
            }),
        appointment: {
          scheduledDate: estimateData.scheduledDate,
          startTime: estimateData.scheduledTime,
          endTime: calculateEndTime(
            estimateData.scheduledTime,
            estimateType === "repipe" ? 2 : 1
          ),
          assignedTo: estimateData.assignedTo,
          assignedToId: estimateData.assignedToId,
          assignedRole: estimateType === "repipe" ? "salesman" : "service_tech",
        },
      };

      const estimateResponse = await fetch("/api/crm/estimates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(estimatePayload),
      });

      if (!estimateResponse.ok) throw new Error("Failed to create estimate");
      const estimate = await estimateResponse.json();

      setAlert({
        type: "success",
        message: `✓ Estimate ${estimate.estimateNumber} created successfully!\nScheduled for ${estimateData.scheduledDate} at ${estimateData.scheduledTime}\nAssigned to: ${estimateData.assignedTo}`,
      });

      // Reset form after 3 seconds
      setTimeout(() => {
        resetForm();
      }, 3000);
    } catch (error) {
      console.error("Submit error:", error);
      setAlert({
        type: "error",
        message: `Failed to create estimate: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateEndTime = (startTime, hours) => {
    if (!startTime) return "";
    const [h, m] = startTime.split(":").map(Number);
    const endHour = h + hours;
    return `${endHour.toString().padStart(2, "0")}:${m
      .toString()
      .padStart(2, "0")}`;
  };

  const resetForm = () => {
    setStep(0);
    setEstimateType("");
    setSearchQuery("");
    setSelectedCustomer(null);
    setIsNewCustomer(false);
    setCustomerData({
      firstName: "",
      lastName: "",
      primaryPhone: "",
      secondaryPhone: "",
      email: "",
      preferredContact: "phone",
      serviceAddress: "",
      serviceCity: "",
      serviceState: "",
      serviceZip: "",
      billingAddress: "",
      billingCity: "",
      billingState: "",
      billingZip: "",
      billingSameAsService: true,
      isGated: false,
      gateType: "",
      gateInstructions: "",
      referralSource: "",
    });
    setEstimateData({
      bedrooms: "",
      bathrooms: "",
      stories: "1",
      yearBuilt: "",
      hasLeak: false,
      hasWaterFiltration: false,
      serviceDescription: "",
      initialRequest: "",
      scheduledDate: "",
      scheduledTime: "",
      assignedTo: "",
      assignedToId: "",
    });
    setAlert(null);
  };

  const filteredStaff = staff.filter((s) =>
    estimateType === "repipe"
      ? s.role === "salesman"
      : s.role === "service_tech"
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-indigo-700 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-xl shadow-2xl p-8">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-800">
              Customer Intake
            </h1>
            <p className="text-gray-600 mt-1">Simpex Repipe & Plumbing</p>
          </div>

          {/* Alert */}
          {alert && (
            <div
              className={`mb-6 p-4 rounded-lg ${
                alert.type === "success"
                  ? "bg-green-50 text-green-800 border border-green-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              <pre className="whitespace-pre-wrap font-sans">
                {alert.message}
              </pre>
            </div>
          )}

          {/* Progress Steps */}
          <div className="flex items-center justify-between mb-8">
            {[
              "Welcome",
              "Customer Info",
              "Estimate Type",
              "Details",
              "Schedule",
            ].map((label, idx) => (
              <div key={idx} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    step >= idx
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-300 text-gray-600"
                  }`}
                >
                  {idx + 1}
                </div>
                {idx < 4 && (
                  <div
                    className={`w-16 h-1 mx-2 ${
                      step > idx ? "bg-indigo-600" : "bg-gray-300"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Step Content */}
          <div className="min-h-[400px]">
            {/* Step 0: Welcome Script */}
            {step === 0 && (
              <div className="space-y-6">
                <div className="bg-blue-50 border-l-4 border-blue-600 p-6 rounded">
                  <p className="text-lg text-blue-900 font-medium">
                    "Hello and thank you for calling Simpex Repipe and Plumbing.
                    How can I assist you today?"
                  </p>
                </div>

                <div className="bg-yellow-50 border-l-4 border-yellow-600 p-4 rounded">
                  <p className="text-sm text-yellow-900">
                    <strong>Listen to customer response</strong> - They will
                    explain their need (repipe or service request)
                  </p>
                </div>

                <button
                  onClick={() => setStep(1)}
                  className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 font-medium"
                >
                  Continue to Customer Information
                </button>
              </div>
            )}

            {/* Step 1: Customer Search/Info */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="bg-blue-50 border-l-4 border-blue-600 p-6 rounded">
                  <p className="text-lg text-blue-900 font-medium mb-2">
                    "Can we start by getting your name - first and last?"
                  </p>
                  <p className="text-blue-900">"Can you spell that for me?"</p>
                </div>

                {/* Customer Search */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Search Existing Customer
                  </label>
                  <div className="relative">
                    <Search
                      className="absolute left-3 top-3 text-gray-400"
                      size={20}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Type name, phone, or address..."
                      className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {searchResults.length > 0 && (
                    <div className="mt-2 border rounded-lg max-h-60 overflow-y-auto">
                      {searchResults.map((customer) => (
                        <div
                          key={customer.id}
                          onClick={() => selectCustomer(customer)}
                          className="p-4 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                        >
                          <div className="font-semibold">{customer.name}</div>
                          <div className="text-sm text-gray-600">
                            {customer.primaryPhone}
                          </div>
                          <div className="text-sm text-gray-600">
                            {customer.serviceAddress}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* New Customer Form */}
                <div className="border-t pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lg">
                      New Customer Information
                    </h3>
                    <button
                      onClick={() => setIsNewCustomer(true)}
                      className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                    >
                      + Create New Customer
                    </button>
                  </div>

                  {isNewCustomer && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            First Name *
                          </label>
                          <input
                            type="text"
                            value={customerData.firstName}
                            onChange={(e) =>
                              setCustomerData({
                                ...customerData,
                                firstName: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Last Name *
                          </label>
                          <input
                            type="text"
                            value={customerData.lastName}
                            onChange={(e) =>
                              setCustomerData({
                                ...customerData,
                                lastName: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
                        <p className="text-blue-900">"And your address?"</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Service Address *
                        </label>
                        <input
                          type="text"
                          value={customerData.serviceAddress}
                          onChange={(e) =>
                            setCustomerData({
                              ...customerData,
                              serviceAddress: e.target.value,
                            })
                          }
                          placeholder="Street address"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            City *
                          </label>
                          <input
                            type="text"
                            value={customerData.serviceCity}
                            onChange={(e) =>
                              setCustomerData({
                                ...customerData,
                                serviceCity: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            State *
                          </label>
                          <input
                            type="text"
                            value={customerData.serviceState}
                            onChange={(e) =>
                              setCustomerData({
                                ...customerData,
                                serviceState: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            ZIP *
                          </label>
                          <input
                            type="text"
                            value={customerData.serviceZip}
                            onChange={(e) =>
                              setCustomerData({
                                ...customerData,
                                serviceZip: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Primary Phone *
                          </label>
                          <input
                            type="tel"
                            value={customerData.primaryPhone}
                            onChange={(e) =>
                              setCustomerData({
                                ...customerData,
                                primaryPhone: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Secondary Phone
                          </label>
                          <input
                            type="tel"
                            value={customerData.secondaryPhone}
                            onChange={(e) =>
                              setCustomerData({
                                ...customerData,
                                secondaryPhone: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          value={customerData.email}
                          onChange={(e) =>
                            setCustomerData({
                              ...customerData,
                              email: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Best way to communicate?
                        </label>
                        <div className="flex gap-4">
                          {["phone", "text", "email"].map((method) => (
                            <label key={method} className="flex items-center">
                              <input
                                type="radio"
                                value={method}
                                checked={
                                  customerData.preferredContact === method
                                }
                                onChange={(e) =>
                                  setCustomerData({
                                    ...customerData,
                                    preferredContact: e.target.value,
                                  })
                                }
                                className="mr-2"
                              />
                              <span className="capitalize">{method}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Billing Address */}
                      <div className="border-t pt-4">
                        <label className="flex items-center mb-3">
                          <input
                            type="checkbox"
                            checked={customerData.billingSameAsService}
                            onChange={(e) =>
                              handleBillingSameChange(e.target.checked)
                            }
                            className="mr-2"
                          />
                          <span className="font-medium">
                            Billing address same as service address
                          </span>
                        </label>

                        {!customerData.billingSameAsService && (
                          <div className="space-y-3">
                            <input
                              type="text"
                              value={customerData.billingAddress}
                              onChange={(e) =>
                                setCustomerData({
                                  ...customerData,
                                  billingAddress: e.target.value,
                                })
                              }
                              placeholder="Billing street address"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                            />
                            <div className="grid grid-cols-3 gap-3">
                              <input
                                type="text"
                                value={customerData.billingCity}
                                onChange={(e) =>
                                  setCustomerData({
                                    ...customerData,
                                    billingCity: e.target.value,
                                  })
                                }
                                placeholder="City"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                              />
                              <input
                                type="text"
                                value={customerData.billingState}
                                onChange={(e) =>
                                  setCustomerData({
                                    ...customerData,
                                    billingState: e.target.value,
                                  })
                                }
                                placeholder="State"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                              />
                              <input
                                type="text"
                                value={customerData.billingZip}
                                onChange={(e) =>
                                  setCustomerData({
                                    ...customerData,
                                    billingZip: e.target.value,
                                  })
                                }
                                placeholder="ZIP"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Gate Info */}
                      <div className="border-t pt-4">
                        <label className="flex items-center mb-3">
                          <input
                            type="checkbox"
                            checked={customerData.isGated}
                            onChange={(e) =>
                              setCustomerData({
                                ...customerData,
                                isGated: e.target.checked,
                              })
                            }
                            className="mr-2"
                          />
                          <span className="font-medium">
                            Is the property gated?
                          </span>
                        </label>

                        {customerData.isGated && (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Gate Type
                              </label>
                              <select
                                value={customerData.gateType}
                                onChange={(e) =>
                                  setCustomerData({
                                    ...customerData,
                                    gateType: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                              >
                                <option value="">Select...</option>
                                <option value="code">Gate Code</option>
                                <option value="guard">Guard</option>
                                <option value="call">Call for Entry</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Gate Instructions
                              </label>
                              <textarea
                                value={customerData.gateInstructions}
                                onChange={(e) =>
                                  setCustomerData({
                                    ...customerData,
                                    gateInstructions: e.target.value,
                                  })
                                }
                                placeholder="e.g., Code is 1234, or call guard and mention customer name"
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Referral Source */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          How did you hear about us?
                        </label>
                        <input
                          type="text"
                          value={customerData.referralSource}
                          onChange={(e) =>
                            setCustomerData({
                              ...customerData,
                              referralSource: e.target.value,
                            })
                          }
                          placeholder="e.g., Google, referral, sign, etc."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(0)}
                    className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    Back
                  </button>
                  <button
                    onClick={() => setStep(2)}
                    disabled={!isNewCustomer && !selectedCustomer}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Estimate Type */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="bg-blue-50 border-l-4 border-blue-600 p-6 rounded">
                  <p className="text-lg text-blue-900 font-medium">
                    "Are you looking for a repipe estimate or a service call?"
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <button
                    onClick={() => {
                      setEstimateType("repipe");
                      setStep(3);
                    }}
                    className={`p-8 border-2 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition ${
                      estimateType === "repipe"
                        ? "border-indigo-600 bg-indigo-50"
                        : "border-gray-300"
                    }`}
                  >
                    <div className="text-4xl mb-2">🔧</div>
                    <div className="font-bold text-xl mb-2">
                      Repipe Estimate
                    </div>
                    <div className="text-sm text-gray-600">
                      Full property repiping assessment
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setEstimateType("service");
                      setStep(3);
                    }}
                    className={`p-8 border-2 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition ${
                      estimateType === "service"
                        ? "border-indigo-600 bg-indigo-50"
                        : "border-gray-300"
                    }`}
                  >
                    <div className="text-4xl mb-2">🚰</div>
                    <div className="font-bold text-xl mb-2">
                      Service Estimate
                    </div>
                    <div className="text-sm text-gray-600">
                      Plumbing service or repair
                    </div>
                  </button>
                </div>

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(1)}
                    className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    Back
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Estimate Details */}
            {step === 3 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800">
                  {estimateType === "repipe" ? "Repipe" : "Service"} Details
                </h2>

                {estimateType === "repipe" ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Number of Bedrooms
                        </label>
                        <input
                          type="number"
                          value={estimateData.bedrooms}
                          onChange={(e) =>
                            setEstimateData({
                              ...estimateData,
                              bedrooms: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Number of Bathrooms
                        </label>
                        <input
                          type="number"
                          value={estimateData.bathrooms}
                          onChange={(e) =>
                            setEstimateData({
                              ...estimateData,
                              bathrooms: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Stories
                        </label>
                        <select
                          value={estimateData.stories}
                          onChange={(e) =>
                            setEstimateData({
                              ...estimateData,
                              stories: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="1">1 Story</option>
                          <option value="2">2 Story</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Year Built
                        </label>
                        <input
                          type="number"
                          value={estimateData.yearBuilt}
                          onChange={(e) =>
                            setEstimateData({
                              ...estimateData,
                              yearBuilt: e.target.value,
                            })
                          }
                          placeholder="e.g., 1985"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={estimateData.hasLeak}
                          onChange={(e) =>
                            setEstimateData({
                              ...estimateData,
                              hasLeak: e.target.checked,
                            })
                          }
                          className="mr-2"
                        />
                        <span>Do they currently have a leak?</span>
                      </label>

                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={estimateData.hasWaterFiltration}
                          onChange={(e) =>
                            setEstimateData({
                              ...estimateData,
                              hasWaterFiltration: e.target.checked,
                            })
                          }
                          className="mr-2"
                        />
                        <span>
                          Do they have any water filtration systems installed?
                        </span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Why are they calling? (Initial Request)
                      </label>
                      <textarea
                        value={estimateData.initialRequest}
                        onChange={(e) =>
                          setEstimateData({
                            ...estimateData,
                            initialRequest: e.target.value,
                          })
                        }
                        placeholder="Type what the customer is requesting or their concerns..."
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Service Description *
                      </label>
                      <textarea
                        value={estimateData.serviceDescription}
                        onChange={(e) =>
                          setEstimateData({
                            ...estimateData,
                            serviceDescription: e.target.value,
                          })
                        }
                        placeholder="Describe the customer's requested service in detail..."
                        rows={6}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Why are they calling? (Initial Request)
                      </label>
                      <textarea
                        value={estimateData.initialRequest}
                        onChange={(e) =>
                          setEstimateData({
                            ...estimateData,
                            initialRequest: e.target.value,
                          })
                        }
                        placeholder="Brief summary of their call reason..."
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(2)}
                    className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    Back
                  </button>
                  <button
                    onClick={() => setStep(4)}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                  >
                    Continue to Schedule
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Schedule Appointment */}
            {step === 4 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800">
                  Schedule Appointment
                </h2>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date *
                    </label>
                    <input
                      type="date"
                      value={estimateData.scheduledDate}
                      onChange={(e) =>
                        setEstimateData({
                          ...estimateData,
                          scheduledDate: e.target.value,
                        })
                      }
                      min={new Date().toISOString().split("T")[0]}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Time *
                    </label>
                    <input
                      type="time"
                      value={estimateData.scheduledTime}
                      onChange={(e) =>
                        setEstimateData({
                          ...estimateData,
                          scheduledTime: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assign{" "}
                    {estimateType === "repipe" ? "Salesman" : "Service Tech"} *
                  </label>
                  <select
                    value={estimateData.assignedToId}
                    onChange={(e) => {
                      const selected = filteredStaff.find(
                        (s) => s.id === e.target.value
                      );
                      setEstimateData({
                        ...estimateData,
                        assignedToId: e.target.value,
                        assignedTo: selected?.name || "",
                      });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Select...</option>
                    {filteredStaff.map((staff) => (
                      <option key={staff.id} value={staff.id}>
                        {staff.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold mb-2">Appointment Summary</h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <strong>Customer:</strong>{" "}
                      {selectedCustomer?.name ||
                        `${customerData.firstName} ${customerData.lastName}`}
                    </div>
                    <div>
                      <strong>Type:</strong>{" "}
                      {estimateType === "repipe"
                        ? "Repipe Estimate"
                        : "Service Estimate"}
                    </div>
                    <div>
                      <strong>Date:</strong>{" "}
                      {estimateData.scheduledDate || "Not set"}
                    </div>
                    <div>
                      <strong>Time:</strong>{" "}
                      {estimateData.scheduledTime || "Not set"}
                    </div>
                    <div>
                      <strong>Duration:</strong>{" "}
                      {estimateType === "repipe" ? "2 hours" : "1 hour"}
                    </div>
                    <div>
                      <strong>Assigned to:</strong>{" "}
                      {estimateData.assignedTo || "Not assigned"}
                    </div>
                    <div>
                      <strong>Address:</strong> {customerData.serviceAddress},{" "}
                      {customerData.serviceCity}, {customerData.serviceState}{" "}
                      {customerData.serviceZip}
                    </div>
                    {customerData.isGated && (
                      <div>
                        <strong>Gate:</strong> {customerData.gateType} -{" "}
                        {customerData.gateInstructions}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(3)}
                    className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={
                      loading ||
                      !estimateData.scheduledDate ||
                      !estimateData.scheduledTime ||
                      !estimateData.assignedToId
                    }
                    className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 font-medium disabled:opacity-50"
                  >
                    {loading ? "Creating..." : "Create Estimate"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
