import React, { useState, KeyboardEvent, ChangeEvent } from "react";

export const BettyWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState<string>("");

  const handleSend = (): void => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, `You: ${input}`, "Betty: Got it!"]);
    setInput("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter") handleSend();
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setInput(e.target.value);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {isOpen ? (
        <div className="bg-white shadow-xl rounded-2xl w-80 h-96 flex flex-col">
          <div className="flex items-center justify-between bg-indigo-600 text-white p-3 rounded-t-2xl">
            <span className="font-semibold">Betty</span>
            <button onClick={() => setIsOpen(false)}>×</button>
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-2 text-sm">
            {messages.map((msg, i) => (
              <div key={i} className="p-2 bg-gray-100 rounded">
                {msg}
              </div>
            ))}
          </div>

          <div className="p-3 border-t flex gap-2">
            <input
              value={input}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              className="flex-1 border rounded-lg px-3 py-1 text-sm focus:outline-none"
              placeholder="Ask Betty..."
            />
            <button
              onClick={handleSend}
              className="bg-indigo-600 text-white rounded-lg px-3 py-1"
            >
              Send
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-indigo-600 text-white p-4 rounded-full shadow-lg"
          aria-label="Open Betty chat"
        >
          💬
        </button>
      )}
    </div>
  );
};
