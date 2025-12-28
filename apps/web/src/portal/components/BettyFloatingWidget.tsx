// apps/web/src/portal/components/BettyFloatingWidget.tsx
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Customer, Message } from "../types";

interface Message {
  text: string;
  sender: "user" | "betty";
  timestamp: Date;
}

export default function BettyFloatingWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setTimeout(() => {
        setMessages([
          {
            text: "Hi! I'm Betty, your project coordinator. I can help answer questions about your project, documents, and services. What can I help you with today?",
            sender: "betty",
            timestamp: new Date(),
          },
        ]);
      }, 500);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOpenChat = (e: CustomEvent) => {
      setIsOpen(true);
      const customerId = e.detail?.customerId;
    };

    window.addEventListener("openBettyChat", handleOpenChat as EventListener);

    return () => {
      window.removeEventListener(
        "openBettyChat",
        handleOpenChat as EventListener
      );
    };
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setMessages((prev) => [
      ...prev,
      { text: userMessage, sender: "user", timestamp: new Date() },
    ]);
    setInput("");
    setIsTyping(true);

    // Re-focus input immediately after sending
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    try {
      const response = await axios.post("http://localhost:3001/betty/chat", {
        message: userMessage,
      });

      const bettyResponse =
        response.data.response ||
        response.data.reply ||
        "I'm having trouble understanding that. Could you rephrase?";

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
        // Keep focus on input
        inputRef.current?.focus();
      }, 800);
    } catch (error) {
      console.error("Betty error:", error);
      setMessages((prev) => [
        ...prev,
        {
          text: "I'm having connection issues. Please try again in a moment.",
          sender: "betty",
          timestamp: new Date(),
        },
      ]);
      setIsTyping(false);
      inputRef.current?.focus();
    }
  };

  return (
    <>
      {/* Floating Chat Bubble */}
      {!isOpen && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            zIndex: 9999,
          }}
        >
          <button
            onClick={() => setIsOpen(true)}
            style={{
              position: "relative",
              width: "70px",
              height: "70px",
              background: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
              border: "none",
              borderRadius: "50% 50% 50% 8px",
              boxShadow: "0 8px 24px rgba(99, 102, 241, 0.4)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.3s ease",
              animation: "float 3s ease-in-out infinite",
              padding: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "scale(1.1) translateY(-5px)";
              e.currentTarget.style.boxShadow =
                "0 12px 32px rgba(99, 102, 241, 0.6)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1) translateY(0)";
              e.currentTarget.style.boxShadow =
                "0 8px 24px rgba(99, 102, 241, 0.4)";
            }}
            aria-label="Chat with Betty"
          >
            <div
              style={{
                position: "absolute",
                top: "8px",
                left: "12px",
                width: "30px",
                height: "30px",
                borderRadius: "50%",
                background:
                  "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.5), transparent)",
                pointerEvents: "none",
              }}
            />

            <div
              style={{
                display: "flex",
                gap: "5px",
                position: "relative",
                zIndex: 1,
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  background: "white",
                  borderRadius: "50%",
                  animation: "bounce1 1.4s ease-in-out infinite",
                }}
              />
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  background: "white",
                  borderRadius: "50%",
                  animation: "bounce2 1.4s ease-in-out infinite",
                }}
              />
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  background: "white",
                  borderRadius: "50%",
                  animation: "bounce3 1.4s ease-in-out infinite",
                }}
              />
            </div>

            <div
              style={{
                position: "absolute",
                top: "-4px",
                right: "-4px",
                width: "20px",
                height: "20px",
                background: "#EF4444",
                border: "3px solid white",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "10px",
                fontWeight: "bold",
                color: "white",
                animation: "pulse 2s ease-in-out infinite",
              }}
            >
              💬
            </div>
          </button>
        </div>
      )}

      {/* Slide-Out Chat Panel */}
      {isOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            bottom: 0,
            width: "420px",
            background: "white",
            boxShadow: "-4px 0 24px rgba(0,0,0,0.15)",
            zIndex: 10000,
            display: "flex",
            flexDirection: "column",
            animation: "slideIn 0.3s ease-out",
          }}
        >
          {/* Header */}
          <div
            style={{
              background: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
              color: "white",
              padding: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  background: "rgba(255,255,255,0.2)",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "24px",
                }}
              >
                💬
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>
                  Betty
                </h3>
                <p style={{ margin: 0, fontSize: "13px", opacity: 0.9 }}>
                  Project Coordinator
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: "rgba(255,255,255,0.2)",
                border: "none",
                color: "white",
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                cursor: "pointer",
                fontSize: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "rgba(255,255,255,0.3)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "rgba(255,255,255,0.2)")
              }
            >
              ×
            </button>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "20px",
              background: "linear-gradient(to bottom, #F9FAFB, #FFFFFF)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent:
                    msg.sender === "user" ? "flex-end" : "flex-start",
                  animation: "fadeIn 0.3s ease-out",
                }}
              >
                {msg.sender === "betty" && (
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                      fontWeight: "bold",
                      fontSize: "14px",
                      marginRight: "8px",
                      flexShrink: 0,
                    }}
                  >
                    B
                  </div>
                )}
                <div
                  style={{
                    maxWidth: "75%",
                    padding: "12px 16px",
                    borderRadius: "16px",
                    background:
                      msg.sender === "user"
                        ? "linear-gradient(135deg, #6366F1, #8B5CF6)"
                        : "white",
                    color: msg.sender === "user" ? "white" : "#1F2937",
                    boxShadow:
                      msg.sender === "betty"
                        ? "0 2px 8px rgba(0,0,0,0.08)"
                        : "none",
                    borderBottomRightRadius:
                      msg.sender === "user" ? "4px" : "16px",
                    borderBottomLeftRadius:
                      msg.sender === "betty" ? "4px" : "16px",
                  }}
                >
                  <div style={{ fontSize: "14px", lineHeight: "1.5" }}>
                    {msg.text}
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      marginTop: "4px",
                      opacity: 0.7,
                    }}
                  >
                    {msg.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              </div>
            ))}
            {isTyping && (
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  animation: "fadeIn 0.3s",
                }}
              >
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    fontWeight: "bold",
                    fontSize: "14px",
                    marginRight: "8px",
                  }}
                >
                  B
                </div>
                <div
                  style={{
                    background: "white",
                    padding: "16px",
                    borderRadius: "16px",
                    borderBottomLeftRadius: "4px",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                  }}
                >
                  <div style={{ display: "flex", gap: "4px" }}>
                    <div
                      style={{
                        width: "8px",
                        height: "8px",
                        background: "#9CA3AF",
                        borderRadius: "50%",
                        animation: "bounce1 1s infinite",
                      }}
                    />
                    <div
                      style={{
                        width: "8px",
                        height: "8px",
                        background: "#9CA3AF",
                        borderRadius: "50%",
                        animation: "bounce2 1s infinite",
                      }}
                    />
                    <div
                      style={{
                        width: "8px",
                        height: "8px",
                        background: "#9CA3AF",
                        borderRadius: "50%",
                        animation: "bounce3 1s infinite",
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div
            style={{
              padding: "20px",
              borderTop: "1px solid #E5E7EB",
              background: "white",
            }}
          >
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) =>
                  e.key === "Enter" && !isTyping && handleSend()
                }
                placeholder="Type your message..."
                disabled={isTyping}
                style={{
                  flex: 1,
                  padding: "12px 16px",
                  border: "2px solid #E5E7EB",
                  borderRadius: "24px",
                  fontSize: "14px",
                  outline: "none",
                  transition: "border-color 0.2s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#6366F1")}
                onBlur={(e) => (e.target.style.borderColor = "#E5E7EB")}
              />
              <button
                onClick={handleSend}
                disabled={isTyping || !input.trim()}
                style={{
                  background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                  color: "white",
                  border: "none",
                  borderRadius: "50%",
                  width: "48px",
                  height: "48px",
                  cursor: "pointer",
                  fontSize: "20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "transform 0.2s",
                  opacity: isTyping || !input.trim() ? 0.5 : 1,
                }}
                onMouseEnter={(e) =>
                  !isTyping &&
                  input.trim() &&
                  (e.currentTarget.style.transform = "scale(1.05)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.transform = "scale(1)")
                }
              >
                ➤
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.8; }
        }
        @keyframes bounce1 {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
        @keyframes bounce2 {
          0%, 60%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
        @keyframes bounce3 {
          0%, 60%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  );
}
