import React, { useState, useEffect } from "react";
import { Clock, User, ChevronLeft, ChevronRight, Plus } from "lucide-react";

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("week");
  const [staff, setStaff] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState("all");
  const [loading, setLoading] = useState(true);
  const [draggedEvent, setDraggedEvent] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showNewAppointmentModal, setShowNewAppointmentModal] = useState(false);

  useEffect(() => {
    fetchStaff();
    fetchAppointments();
  }, [currentDate, selectedStaff, view]);

  const fetchStaff = async () => {
    try {
      const response = await fetch("/api/crm/staff?active=true");
      const data = await response.json();
      setStaff(data);
    } catch (error) {
      console.error("Failed to load staff:", error);
    }
  };

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      let startDate, endDate;

      if (view === "day") {
        startDate = new Date(currentDate);
        endDate = new Date(currentDate);
      } else if (view === "week") {
        startDate = getWeekStart(currentDate);
        endDate = getWeekEnd(currentDate);
      } else {
        startDate = new Date();
        endDate = new Date();
        endDate.setDate(endDate.getDate() + 14);
      }

      let url = `/api/crm/appointments?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`;
      if (selectedStaff !== "all") url += `&staffId=${selectedStaff}`;

      const response = await fetch(url);
      const data = await response.json();
      setAppointments(data);
    } catch (error) {
      console.error("Failed to load appointments:", error);
    } finally {
      setLoading(false);
    }
  };

  const getWeekStart = (date: Date) => {
    const d = new Date(date);
    const diff = d.getDate() - d.getDay();
    d.setDate(diff);
    return new Date(d);
  };

  const getWeekEnd = (date: Date) => {
    const start = getWeekStart(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return end;
  };

  const getWeekDays = () => {
    if (view === "day") return [currentDate];

    const start = getWeekStart(currentDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  };

  const timeSlots = Array.from({ length: 18 }, (_, i) => {
    const hour = i + 6;
    return `${hour.toString().padStart(2, "0")}:00`;
  });

  const handlePrev = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - (view === "day" ? 1 : 7));
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + (view === "day" ? 1 : 7));
    setCurrentDate(d);
  };

  const getAppointmentsForDay = (day: Date) => {
    const d = day.toISOString().split("T")[0];
    return appointments.filter(
      (a) => new Date(a.scheduledDate).toISOString().split("T")[0] === d
    );
  };

  const getAppointmentStyle = (apt) => {
    const [sh, sm] = apt.startTime.split(":").map(Number);
    const [eh, em] = apt.endTime.split(":").map(Number);

    const startMin = (sh - 6) * 60 + sm;
    const dur = eh * 60 + em - (sh * 60 + sm);

    const staffMember = staff.find((s) => s.id === apt.assignedToId);

    return {
      top: `${startMin}px`,
      height: `${dur}px`,
      backgroundColor: staffMember?.color || "#3B82F6",
      opacity: 0.9,
    };
  };

  const handleDragStart = (e, apt) => {
    setDraggedEvent(apt);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = async (e, day, time) => {
    e.preventDefault();
    if (!draggedEvent) return;

    try {
      const dateStr = day.toISOString().split("T")[0];
      const [hour, min] = time.split(":").map(Number);

      const duration = draggedEvent.estimate?.type === "repipe" ? 2 : 1;
      const endHour = hour + duration;
      const endTime = `${endHour.toString().padStart(2, "0")}:${min
        .toString()
        .padStart(2, "0")}`;

      const response = await fetch(`/api/crm/appointments/${draggedEvent.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduledDate: dateStr,
          startTime: time,
          endTime,
        }),
      });

      if (response.ok) fetchAppointments();
    } catch (err) {
      console.error(err);
    }

    setDraggedEvent(null);
  };

  const sortedAppointments = [...appointments].sort((a, b) => {
    const dA = new Date(a.scheduledDate).getTime();
    const dB = new Date(b.scheduledDate).getTime();
    if (dA !== dB) return dA - dB;
    return a.startTime.localeCompare(b.startTime);
  });

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex flex-col md:flex-row justify-between gap-4 mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">
                Schedule Calendar
              </h1>
              <p className="text-gray-600 text-sm mt-1">
                Manage appointments and staff schedules
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg"
            >
              Today
            </button>

            <div className="flex items-center gap-2">
              <button onClick={handlePrev} className="p-2 border rounded-lg">
                <ChevronLeft size={20} />
              </button>

              <span className="font-semibold text-lg px-4">
                {view === "day"
                  ? currentDate.toLocaleDateString("en-US")
                  : currentDate.toLocaleDateString("en-US", {
                      month: "long",
                      year: "numeric",
                    })}
              </span>

              <button onClick={handleNext} className="p-2 border rounded-lg">
                <ChevronRight size={20} />
              </button>
            </div>

            <button
              onClick={() => setShowNewAppointmentModal(true)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2"
            >
              <Plus size={18} /> New
            </button>
          </div>

          {/* VIEW SELECTOR */}
          <div className="flex items-center gap-3 mt-4">
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setView("day")}
                className={`px-3 py-1.5 rounded ${
                  view === "day" ? "bg-white shadow-sm" : ""
                }`}
              >
                Day
              </button>
              <button
                onClick={() => setView("week")}
                className={`px-3 py-1.5 rounded ${
                  view === "week" ? "bg-white shadow-sm" : ""
                }`}
              >
                Week
              </button>
              <button
                onClick={() => setView("list")}
                className={`px-3 py-1.5 rounded ${
                  view === "list" ? "bg-white shadow-sm" : ""
                }`}
              >
                List
              </button>
            </div>

            <select
              value={selectedStaff}
              onChange={(e) => setSelectedStaff(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="all">All Staff</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* MAIN CONTENT */}
        {loading ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center text-gray-500">
            Loading calendar...
          </div>
        ) : view === "list" ? (
          <div className="bg-white rounded-lg shadow-sm divide-y">
            {sortedAppointments.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No appointments scheduled
              </div>
            ) : (
              sortedAppointments.map((apt) => {
                const staffMember = staff.find(
                  (s) => s.id === apt.assignedToId
                );
                return (
                  <div
                    key={apt.id}
                    onClick={() => setSelectedAppointment(apt)}
                    className="p-4 hover:bg-gray-50 cursor-pointer"
                  >
                    <div className="flex items-start gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold">
                          {new Date(apt.scheduledDate).getDate()}
                        </div>
                        <div className="text-xs">
                          {new Date(apt.scheduledDate).toLocaleDateString(
                            "en-US",
                            { month: "short" }
                          )}
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <div
                            className="w-3 h-3 rounded"
                            style={{ backgroundColor: staffMember?.color }}
                          />
                          <span className="font-semibold truncate">
                            {apt.estimate?.customer?.name}
                          </span>
                          <span className="ml-auto px-2 py-0.5 rounded-full text-xs bg-gray-100">
                            {apt.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <Clock size={14} />
                            {apt.startTime} - {apt.endTime}
                          </span>
                          <span className="flex items-center gap-1">
                            <User size={14} />
                            {apt.assignedTo || staffMember?.name}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <div className="min-w-[800px]">
                {/* DAY HEADERS */}
                <div
                  className="grid border-b sticky top-0 bg-white"
                  style={{
                    gridTemplateColumns: `80px repeat(${
                      getWeekDays().length
                    }, 1fr)`,
                  }}
                >
                  <div className="border-r p-2 bg-gray-50" />
                  {getWeekDays().map((day, idx) => (
                    <div
                      key={idx}
                      className="border-r p-2 text-center bg-gray-50"
                    >
                      <div className="font-semibold text-sm">
                        {day.toLocaleDateString("en-US", { weekday: "short" })}
                      </div>
                      <div className="text-xl font-bold">{day.getDate()}</div>
                    </div>
                  ))}
                </div>

                {/* TIME SLOTS */}
                {timeSlots.map((time) => (
                  <div
                    key={time}
                    className="grid border-b"
                    style={{
                      height: "60px",
                      gridTemplateColumns: `80px repeat(${
                        getWeekDays().length
                      }, 1fr)`,
                    }}
                  >
                    <div className="border-r p-2 text-xs">{time}</div>

                    {getWeekDays().map((day) => (
                      <div
                        key={`${day}-${time}`}
                        className="border-r relative"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleDrop(e, day, time)}
                      >
                        {/* EVENT BLOCKS */}
                        <div className="absolute inset-0 pointer-events-none">
                          {getAppointmentsForDay(day).map((apt) => (
                            <div
                              key={apt.id}
                              className="absolute left-1 right-1 rounded-lg p-2 text-white text-xs cursor-move pointer-events-auto overflow-hidden shadow-md"
                              draggable
                              onDragStart={(e) => handleDragStart(e, apt)}
                              onClick={() => setSelectedAppointment(apt)}
                              style={getAppointmentStyle(apt)}
                            >
                              <div className="font-semibold truncate">
                                {apt.estimate?.customer?.name}
                              </div>
                              <div className="text-xs opacity-90 truncate">
                                {apt.startTime}
                              </div>
                              <div className="text-xs opacity-90 truncate">
                                {apt.assignedTo}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODAL */}
        {selectedAppointment && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedAppointment(null)}
          >
            <div
              className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Appointment Details</h3>
                <button
                  onClick={() => setSelectedAppointment(null)}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-sm font-medium text-gray-500">
                    Customer
                  </div>
                  <div className="text-lg font-semibold">
                    {selectedAppointment.estimate?.customer?.name}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      Date
                    </div>
                    <div className="font-semibold">
                      {new Date(
                        selectedAppointment.scheduledDate
                      ).toLocaleDateString()}
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      Time
                    </div>
                    <div className="font-semibold">
                      {selectedAppointment.startTime} -{" "}
                      {selectedAppointment.endTime}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-sm font-medium text-gray-500">
                    Assigned To
                  </div>
                  <div className="font-semibold">
                    {selectedAppointment.assignedTo}
                  </div>
                </div>

                <div>
                  <button
                    onClick={() => {
                      window.location.href = `/admin/customers/${selectedAppointment.estimate?.customer?.id}/documents`;
                    }}
                    className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    View Customer Documents Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
