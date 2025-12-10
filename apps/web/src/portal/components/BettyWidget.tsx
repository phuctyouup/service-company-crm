// apps/web/src/portal/components/BettyWidget.tsx
// Chat interface only - no floating button
import { useState, useEffect } from "react";
import axios from "axios";
import { Customer, Message } from "../types";

interface BettyWidgetProps {
  customer: Customer | null;
}

const BettyWidget = ({ customer }: BettyWidgetProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (messages.length === 0 && customer) {
      const firstName = customer.name
        ? customer.name.trim().split(" ")[0] || "there"
        : "there";

      const projectType = customer.workHistory?.projectType || "project";
      const address = customer.workHistory?.address || "your location";

      setTimeout(() => {
        setMessages([
          {
            text: `Hi ${firstName}! I'm Betty, your project coordinator for your ${projectType} at ${address}. I have access to all your documents and can answer any questions about your project. What can I help you with today?`,
            sender: "betty",
            timestamp: new Date(),
          },
        ]);
      }, 500);
    }
  }, [customer]);

  const handleSend = async () => {
    if (!input.trim() || !customer) return;

    const userMessage = input.trim();
    setMessages((prev) => [
      ...prev,
      { text: userMessage, sender: "user", timestamp: new Date() },
    ]);
    setInput("");
    setIsTyping(true);

    try {
      const response = await axios.post("http://localhost:3001/betty/chat", {

        message: userMessage,
        customerId: customer.id,
      });

      const bettyResponse =
        response.data.response ||
        "I'm having trouble understanding that. Could you rephrase your question?";

      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            text: bettyResponse,
            sender: "betty",
            timestamp: new Date(),
          },
        ]);
        setIsTyping(false);
      }, 1000);
    } catch (error) {
      console.error("Betty error:", error);
      setMessages((prev) => [
        ...prev,
        {
          text: "I'm having connection issues right now. Please try again in a moment, or call our office at (949) 463-4694.",
          sender: "betty",
          timestamp: new Date(),
        },
      ]);
      setIsTyping(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto bg-gray-50 space-y-3">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${
              msg.sender === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.sender === "betty" && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white font-bold text-sm mr-2 flex-shrink-0">
                B
              </div>
            )}
            <div
              className={`max-w-[75%] p-3 rounded-2xl ${
                msg.sender === "user"
                  ? "bg-indigo-600 text-white rounded-br-sm"
                  : "bg-white text-gray-800 shadow-sm rounded-bl-sm"
              }`}
            >
              <div className="text-sm leading-relaxed">{msg.text}</div>
              <div
                className={`text-xs mt-1 ${
                  msg.sender === "user" ? "text-indigo-100" : "text-gray-400"
                }`}
              >
                {msg.timestamp?.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex items-start">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white font-bold text-sm mr-2">
              B
            </div>
            <div className="bg-white p-3 rounded-2xl rounded-bl-sm shadow-sm">
              <div className="flex space-x-1">
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0ms" }}
                ></div>
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "150ms" }}
                ></div>
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "300ms" }}
                ></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t bg-white">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) =>
              e.key === "Enter" && !isTyping && handleSend()
            }
            className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            placeholder="Ask Betty anything..."
            disabled={isTyping}
          />
          <button
            onClick={handleSend}
            disabled={isTyping || !input.trim()}
            className="bg-indigo-600 text-white rounded-full px-5 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default BettyWidget;
