import { useState } from "react";
import axios from "axios";

interface Message {
  sender: "user" | "betty";
  text: string;
}

export default function ChatWithBetty() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  const sendMessage = async () => {
    if (!input.trim()) return;
    const newMessage: Message = { sender: "user", text: input };
    setMessages((prev) => [...prev, newMessage]);
    setInput("");

    try {
      const response = await axios.post("/api/chat", { message: input });
      const bettyReply: Message = { sender: "betty", text: response.data.reply };
      setMessages((prev) => [...prev, bettyReply]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => [
        ...prev,
        { sender: "betty", text: "Sorry, I ran into an error trying to reply." },
      ]);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <h2 className="text-lg font-semibold text-gray-800 mb-2">Chat with Betty 🤖</h2>
      <div className="flex-1 bg-gray-100 rounded-lg p-3 overflow-y-auto">
        {messages.map((msg, i) => (
          <div key={i} className={`my-2 flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[70%] px-3 py-2 rounded-xl ${
                msg.sender === "user"
                  ? "bg-blue-500 text-white rounded-br-none"
                  : "bg-gray-200 text-gray-800 rounded-bl-none"
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
      </div>
      <div className="flex mt-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Betty something..."
          className="flex-1 border rounded-l-lg p-2 focus:outline-none"
        />
        <button
          onClick={sendMessage}
          className="bg-blue-600 text-white px-4 rounded-r-lg hover:bg-blue-700"
        >
          Send
        </button>
      </div>
    </div>
  );
}
