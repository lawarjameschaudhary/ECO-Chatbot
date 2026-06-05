import React, { useState, useRef } from "react";
import { useChatbot } from "../../context/ChatbotContext";
import { sendMessage } from "../../services/chatbotService";
import styles from "./Chatbot.module.css";

export default function ChatInput() {
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  const {
    state,
    addUserMessage,
    addBotMessage,
    setTyping,
    products,
    addToCart,
    cartTotal,
    startListening,
    stopListening,
    dispatch,
  } = useChatbot();

  const handleSend = async (msg) => {
    const userText = (msg || text).trim();
    if (!userText) return;

    setText("");
    addUserMessage(userText);
    setTyping(true);

    try {
      const response = await sendMessage(userText, {
        products,
        cart: state.cart,
        addToCart,
        cartTotal,
      });
      setTyping(false);
      addBotMessage(response.content, response.type, response.data);
      if (response.quickReplies) {
        dispatch({ type: "SET_QUICK_REPLIES", payload: response.quickReplies });
      }
    } catch (err) {
      setTyping(false);
      addBotMessage(
        "Sorry, I ran into an issue. Please try again. If this persists, contact our support team.",
        "text"
      );
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleVoice = () => {
    if (state.isListening) {
      stopListening();
    } else {
      startListening((transcript) => {
        setText(transcript);
        setTimeout(() => handleSend(transcript), 100);
      });
    }
  };

  return (
    <div className={styles.inputArea}>
      {/* Quick replies */}
      <div className={styles.quickReplies}>
        {state.quickReplies.map((qr, i) => (
          <button
            key={i}
            className={styles.quickReply}
            onClick={() => handleSend(qr)}
          >
            {qr}
          </button>
        ))}
      </div>

      {/* Input row */}
      <div className={styles.inputRow}>
        <textarea
          ref={inputRef}
          className={styles.textInput}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask me anything..."
          rows={1}
          disabled={state.isTyping}
        />

        {/* Voice button */}
        <button
          className={`${styles.iconBtn} ${state.isListening ? styles.listeningBtn : ""}`}
          onClick={handleVoice}
          title={state.isListening ? "Stop listening" : "Voice input"}
          aria-label="Voice input"
        >
          {state.isListening ? (
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2H3v2a9 9 0 0 0 8 8.94V23h2v-2.06A9 9 0 0 0 21 12v-2h-2z" />
            </svg>
          )}
        </button>

        {/* Send button */}
        <button
          className={`${styles.sendBtn} ${!text.trim() ? styles.sendBtnDisabled : ""}`}
          onClick={() => handleSend()}
          disabled={!text.trim() || state.isTyping}
          aria-label="Send message"
        >
          <svg viewBox="0 0 24 24" fill="none" width="18" height="18">
            <path
              d="M22 2L11 13"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M22 2L15 22L11 13L2 9L22 2Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="currentColor"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
