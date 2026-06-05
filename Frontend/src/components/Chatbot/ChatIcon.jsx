import React from "react";
import { useChatbot } from "../../context/ChatbotContext";
import styles from "./Chatbot.module.css";

export default function ChatIcon() {
  const { state, dispatch } = useChatbot();

  return (
    <button
      className={`${styles.chatIcon} ${state.isOpen ? styles.chatIconHidden : ""}`}
      onClick={() => dispatch({ type: "TOGGLE_CHAT" })}
      aria-label="Open chat"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={styles.chatIconSvg}
      >
        <path
          d="M20 2H4C2.9 2 2 2.9 2 4V22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2Z"
          fill="currentColor"
        />
        <circle cx="8" cy="10" r="1.2" fill="white" />
        <circle cx="12" cy="10" r="1.2" fill="white" />
        <circle cx="16" cy="10" r="1.2" fill="white" />
      </svg>

      {state.unreadCount > 0 && (
        <span className={styles.badge}>{state.unreadCount}</span>
      )}

      <span className={styles.chatIconPulse} />
    </button>
  );
}
