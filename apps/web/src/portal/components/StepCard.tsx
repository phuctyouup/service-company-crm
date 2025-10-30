import React from "react";


export default function StepCard({ step }: { step: any }) {
const statusColor = () => {
switch (step.status) {
case "pending":
return "bg-yellow-100 text-yellow-800";
case "waiting_customer":
return "bg-orange-100 text-orange-800";
case "scheduled":
return "bg-blue-100 text-blue-800";
case "upcoming":
return "bg-gray-100 text-gray-700";
case "locked":
return "bg-gray-50 text-gray-500";
default:
return "bg-gray-100 text-gray-700";
}
};


return (
<div className="flex items-start gap-4 p-4 border rounded-lg">
<div className={`w-10 h-10 rounded-full flex items-center justify-center ${statusColor()}`}>
{step.id}
</div>


<div className="flex-1">
<div className="flex justify-between items-start">
<div>
<div className="font-semibold text-gray-800">{step.title}</div>
<div className="text-sm text-gray-600">{step.description}</div>
</div>


<div className="text-right">
{step.date && <div className="text-sm text-gray-500">{step.date}</div>}
<div className="mt-2">
{/* Action button logic placeholder */}
{step.type === "sign" && (
<button className="px-3 py-1 rounded bg-indigo-600 text-white text-sm">Sign</button>
)}
{step.type === "payment" && (
<button className="px-3 py-1 rounded bg-green-600 text-white text-sm">Pay</button>
)}
{step.type === "upload" && (
<button className="px-3 py-1 rounded bg-gray-600 text-white text-sm">Upload</button>
)}
</div>
</div>
</div>
</div>
</div>
);
}
