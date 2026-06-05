import React from "react";
import { useChatbot } from "../../context/ChatbotContext";
import styles from "./Chatbot.module.css";

// ── Helpers ──────────────────────────────────────────────────
function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function parseMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br/>");
}

// ── Typing Indicator ─────────────────────────────────────────
export function TypingIndicator() {
  return (
    <div className={`${styles.messageRow} ${styles.botRow}`}>
      <div className={styles.avatar}>🤖</div>
      <div className={`${styles.bubble} ${styles.botBubble} ${styles.typingBubble}`}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </div>
    </div>
  );
}

// ── Product Card ─────────────────────────────────────────────
function ProductCard({ product }) {
  const { addToCart, dispatch } = useChatbot();

  const handleAddToCart = () => {
    addToCart(product);
    dispatch({
      type: "ADD_MESSAGE",
      payload: {
        id: Date.now(),
        role: "bot",
        type: "text",
        content: `✅ **${product.name}** added to your cart! 🛒\nWould you like to continue shopping or view your cart?`,
        timestamp: new Date().toISOString(),
      },
    });
  };

  return (
    <div className={styles.productCard}>
      <div className={styles.productImageWrap}>
        <span className={styles.productEmoji}>
          {product.category === "Shoes" ? "👟"
            : product.category === "Laptops" ? "💻"
            : product.category === "Phones" ? "📱"
            : product.category === "Headphones" ? "🎧"
            : product.category === "TVs" ? "📺"
            : product.category === "Tablets" ? "📱"
            : product.category === "Clothing" ? "👕"
            : product.category === "Kitchen" ? "🍲"
            : "🛍️"}
        </span>
      </div>
      <div className={styles.productInfo}>
        <p className={styles.productName}>{product.name}</p>
        <p className={styles.productBrand}>{product.brand} · {product.category}</p>
        <div className={styles.productMeta}>
          <span className={styles.productPrice}>${product.price}</span>
          <span className={styles.productRating}>⭐ {product.rating}</span>
        </div>
        <p className={styles.productDesc}>{product.description}</p>
        <button className={styles.addBtn} onClick={handleAddToCart}>
          + Add to Cart
        </button>
      </div>
    </div>
  );
}

// ── Cart Item ────────────────────────────────────────────────
function CartItem({ item }) {
  const { removeFromCart } = useChatbot();
  return (
    <div className={styles.cartItem}>
      <div className={styles.cartItemInfo}>
        <span className={styles.cartItemName}>{item.name}</span>
        <span className={styles.cartItemQty}>× {item.qty}</span>
      </div>
      <div className={styles.cartItemRight}>
        <span className={styles.cartItemPrice}>${(item.price * item.qty).toFixed(2)}</span>
        <button className={styles.removeBtn} onClick={() => removeFromCart(item.id)}>✕</button>
      </div>
    </div>
  );
}

// ── Main Message Component ────────────────────────────────────
export default function Message({ message }) {
  const { state, cartTotal } = useChatbot();
  const isBot = message.role === "bot";
  const isUser = message.role === "user";

  return (
    <div className={`${styles.messageRow} ${isUser ? styles.userRow : styles.botRow}`}>
      {isBot && <div className={styles.avatar}>🤖</div>}

      <div className={styles.messageContent}>
        {/* Text message */}
        {message.type === "text" && (
          <div className={`${styles.bubble} ${isBot ? styles.botBubble : styles.userBubble}`}>
            <p
              dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }}
              className={styles.messageText}
            />
            <span className={styles.timestamp}>{formatTime(message.timestamp)}</span>
          </div>
        )}

        {/* Products message */}
        {message.type === "products" && (
          <div className={`${styles.bubble} ${styles.botBubble} ${styles.productsBubble}`}>
            <p
              dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }}
              className={styles.messageText}
            />
            <div className={styles.productsList}>
              {message.data?.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
            <span className={styles.timestamp}>{formatTime(message.timestamp)}</span>
          </div>
        )}

        {/* Cart message */}
        {message.type === "cart" && (
          <div className={`${styles.bubble} ${styles.botBubble} ${styles.cartBubble}`}>
            <p
              dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }}
              className={styles.messageText}
            />
            <div className={styles.cartList}>
              {message.data?.map((item) => <CartItem key={item.id} item={item} />)}
            </div>
            <div className={styles.cartTotal}>
              <span>Total</span>
              <strong>${cartTotal.toFixed(2)}</strong>
            </div>
            <button className={styles.checkoutBtn}>Proceed to Checkout →</button>
            <span className={styles.timestamp}>{formatTime(message.timestamp)}</span>
          </div>
        )}
      </div>

      {isUser && <div className={styles.userAvatar}>👤</div>}
    </div>
  );
}
