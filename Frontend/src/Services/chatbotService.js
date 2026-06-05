// ─── chatbotService.js ─────────────────────────────────────────────────────
// Rule-based local engine + optional OpenAI bridge

import axios from "axios";

// ══════════════════════════════════════════════════════════════
//  LOCAL RULE-BASED ENGINE
// ══════════════════════════════════════════════════════════════

const POLICIES = {
  shipping: `🚚 **Shipping Policy**\n\n• **Standard Shipping** (5–7 days): FREE on orders over $50, otherwise $5.99\n• **Express Shipping** (2–3 days): $12.99\n• **Overnight Shipping** (next day): $24.99\n• Orders are processed within 1 business day.\n• Tracking number provided via email once shipped.`,

  returns: `↩️ **Return Policy**\n\n• **30-day** hassle-free returns on most items\n• Items must be unused and in original packaging\n• Electronics: 15-day return window\n• **Refund** processed within 5–7 business days\n• Free return shipping for defective items\n• To start a return, visit **My Account → Orders**`,

  payment: `💳 **Payment Methods**\n\n• Visa, Mastercard, American Express\n• PayPal & PayPal Credit\n• Apple Pay & Google Pay\n• Shop Pay (Buy Now, Pay Later)\n• Cryptocurrency (BTC, ETH)\n• All payments encrypted with SSL 256-bit`,

  support: `🎧 **Customer Support**\n\n• **Live Chat**: Mon–Fri, 9am–8pm EST\n• **Email**: support@shopbot.com (24h response)\n• **Phone**: 1-800-SHOPBOT (Mon–Fri 9–6 EST)\n• **Help Center**: help.shopbot.com\n\nWhat specific issue can I help you with?`,

  warranty: `🛡️ **Warranty Information**\n\n• Electronics: 1-year manufacturer warranty\n• Appliances: 2-year limited warranty\n• Clothing/Accessories: 90-day quality guarantee\n• Extended warranty plans available at checkout\n• Warranty claims: warranty@shopbot.com`,
};

// Intent classification patterns
const INTENTS = [
  { name: "greeting", patterns: /^(hi|hello|hey|howdy|sup|good\s*(morning|afternoon|evening)|greetings)/i },
  { name: "bye", patterns: /^(bye|goodbye|see\s*you|later|exit|quit|close)/i },
  { name: "thanks", patterns: /(thanks|thank\s*you|thx|ty|appreciate)/i },
  { name: "cart_view", patterns: /(cart|basket|bag|what.*in.*cart|show.*cart|view.*cart|my.*cart)/i },
  { name: "cart_clear", patterns: /(clear.*cart|empty.*cart|remove.*all)/i },
  { name: "search_product", patterns: /(show|find|search|look|browse|display|give|get|see|want|need)\s+.*?(product|item|shoe|laptop|phone|headphone|clothe|shirt|jean|tv|tablet|kitchen|home|electronics)/i },
  { name: "recommend", patterns: /(recommend|suggest|best|top|good|popular|cheap|affordable|budget|under|less than|below)\s/i },
  { name: "category", patterns: /(categor|department|section|type|kinds?|collection)/i },
  { name: "shipping", patterns: /(ship|deliver|delivery|track|dispatch|courier|how.*long|arrive)/i },
  { name: "returns", patterns: /(return|refund|exchange|send.*back|money.*back)/i },
  { name: "payment", patterns: /(pay|payment|method|credit|debit|card|paypal|apple.*pay|checkout|billing)/i },
  { name: "support", patterns: /(support|help|contact|assist|human|agent|service|problem|issue|complaint)/i },
  { name: "warranty", patterns: /(warrant|guarantee|broken|defect|damage|repair)/i },
  { name: "price", patterns: /(price|cost|how much|expensive|cheap|discount|sale|deal|offer)/i },
];

function detectIntent(text) {
  for (const intent of INTENTS) {
    if (intent.patterns.test(text)) return intent.name;
  }
  return "unknown";
}

// Extract budget from message
function extractBudget(text) {
  const match = text.match(/\$?(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : null;
}

// Extract keywords from message for product search
function extractKeywords(text) {
  const stopWords = new Set([
    "show", "me", "find", "search", "i", "want", "need", "a", "an", "the",
    "some", "please", "can", "you", "get", "give", "look", "for", "under",
    "less", "than", "below", "about", "best", "good", "cheap", "with",
  ]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
}

// Score products against keywords
function searchProducts(keywords, budget, allProducts) {
  return allProducts
    .map((p) => {
      let score = 0;
      const searchable = `${p.name} ${p.category} ${p.brand} ${p.description}`.toLowerCase();
      keywords.forEach((kw) => {
        if (searchable.includes(kw)) score += kw.length > 4 ? 3 : 1;
      });
      if (budget && p.price > budget) score -= 10;
      return { ...p, score };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

// ══════════════════════════════════════════════════════════════
//  MAIN LOCAL HANDLER
// ══════════════════════════════════════════════════════════════

export function processLocalMessage(text, { products, cart, addToCart, cartTotal }) {
  const intent = detectIntent(text);
  const lower = text.toLowerCase();

  // ── Greeting ──────────────────────────────────────────────
  if (intent === "greeting") {
    const greetings = [
      "Hello! 😊 How can I assist your shopping today?",
      "Hey there! Ready to find something amazing? 🛍️",
      "Hi! I'm here to help you shop smarter. What are you looking for?",
    ];
    return {
      content: greetings[Math.floor(Math.random() * greetings.length)],
      type: "text",
      quickReplies: ["Show me products", "Deals today", "Help with order"],
    };
  }

  // ── Goodbye ───────────────────────────────────────────────
  if (intent === "bye") {
    return {
      content: "Thanks for shopping with us! 👋 Have a wonderful day. Feel free to come back anytime!",
      type: "text",
    };
  }

  // ── Thanks ────────────────────────────────────────────────
  if (intent === "thanks") {
    return {
      content: "You're very welcome! 😊 Is there anything else I can help you with?",
      type: "text",
      quickReplies: ["Show products", "View cart", "Nothing, thanks!"],
    };
  }

  // ── View Cart ─────────────────────────────────────────────
  if (intent === "cart_view") {
    if (!cart || cart.length === 0) {
      return {
        content: "Your cart is currently empty 🛒\n\nShall I help you find some products?",
        type: "text",
        quickReplies: ["Show all products", "Best sellers", "Deals"],
      };
    }
    return {
      content: `Here's your cart (${cart.length} item${cart.length > 1 ? "s" : ""}, total: **$${cartTotal.toFixed(2)}**):`,
      type: "cart",
      data: cart,
      quickReplies: ["Continue shopping", "Shipping policy", "Payment methods"],
    };
  }

  // ── Categories ────────────────────────────────────────────
  if (intent === "category") {
    const cats = [...new Set(products.map((p) => p.category))];
    return {
      content: `We carry products in these categories:\n\n${cats.map((c) => `• ${c}`).join("\n")}\n\nWhich one interests you?`,
      type: "text",
      quickReplies: cats.slice(0, 4),
    };
  }

  // ── Shipping ──────────────────────────────────────────────
  if (intent === "shipping") {
    return {
      content: POLICIES.shipping,
      type: "text",
      quickReplies: ["Return policy", "Payment methods", "Contact support"],
    };
  }

  // ── Returns ───────────────────────────────────────────────
  if (intent === "returns") {
    return {
      content: POLICIES.returns,
      type: "text",
      quickReplies: ["Shipping policy", "Contact support", "Payment methods"],
    };
  }

  // ── Payment ───────────────────────────────────────────────
  if (intent === "payment") {
    return {
      content: POLICIES.payment,
      type: "text",
      quickReplies: ["Shipping policy", "Return policy", "View products"],
    };
  }

  // ── Support ───────────────────────────────────────────────
  if (intent === "support") {
    return {
      content: POLICIES.support,
      type: "text",
      quickReplies: ["Shipping policy", "Return policy", "View products"],
    };
  }

  // ── Warranty ──────────────────────────────────────────────
  if (intent === "warranty") {
    return {
      content: POLICIES.warranty,
      type: "text",
      quickReplies: ["Contact support", "Return policy"],
    };
  }

  // ── Price Inquiry (generic) ───────────────────────────────
  if (intent === "price" && !lower.match(/(laptop|shoe|phone|headphone|tv)/)) {
    const cheapest = [...products].sort((a, b) => a.price - b.price).slice(0, 3);
    return {
      content: "We have products across all price ranges! Here are some of our most affordable picks:",
      type: "products",
      data: cheapest,
      quickReplies: ["Laptops under $1000", "Shoes under $150", "Show all products"],
    };
  }

  // ── Product Search / Recommend ────────────────────────────
  const budget = extractBudget(text);
  const keywords = extractKeywords(text);

  // Direct category match
  const categoryMap = {
    shoe: "Shoes", sneaker: "Shoes", boot: "Shoes", sandal: "Shoes",
    laptop: "Laptops", computer: "Laptops", notebook: "Laptops",
    phone: "Phones", mobile: "Phones", smartphone: "Phones",
    headphone: "Headphones", earphone: "Headphones", earbud: "Headphones",
    cloth: "Clothing", shirt: "Clothing", jean: "Clothing", pant: "Clothing",
    tv: "TVs", television: "TVs",
    tablet: "Tablets", ipad: "Tablets",
    kitchen: "Kitchen", appliance: "Kitchen",
  };

  let targetCategory = null;
  for (const [kw, cat] of Object.entries(categoryMap)) {
    if (lower.includes(kw)) { targetCategory = cat; break; }
  }

  let results = [];
  if (targetCategory) {
    results = products.filter((p) => p.category === targetCategory);
    if (budget) results = results.filter((p) => p.price <= budget);
    results = results.sort((a, b) => b.rating - a.rating).slice(0, 5);
  } else if (keywords.length > 0) {
    results = searchProducts(keywords, budget, products);
  }

  if (results.length > 0) {
    const budgetMsg = budget ? ` under $${budget}` : "";
    const catMsg = targetCategory || "products";
    return {
      content: `Found **${results.length}** ${catMsg}${budgetMsg} for you! 🎯`,
      type: "products",
      data: results,
      quickReplies: ["Add to cart", "View cart", "Filter by price"],
    };
  }

  // ── Show All Products ─────────────────────────────────────
  if (/all products|everything|full catalog|browse all/i.test(lower)) {
    return {
      content: `Here's our full catalog of **${products.length} products** across ${[...new Set(products.map(p => p.category))].length} categories:`,
      type: "products",
      data: products.slice(0, 8),
      quickReplies: ["Filter by category", "View cart", "Best sellers"],
    };
  }

  // ── Best Sellers ──────────────────────────────────────────
  if (/best seller|popular|top rated|trending|featured/i.test(lower)) {
    const best = [...products].sort((a, b) => b.rating - a.rating).slice(0, 5);
    return {
      content: "⭐ Here are our **top-rated** products:",
      type: "products",
      data: best,
      quickReplies: ["View cart", "Shipping policy", "Return policy"],
    };
  }

  // ── Fallback ──────────────────────────────────────────────
  return {
    content: "I'm not sure I understood that. Here are some things I can help with:",
    type: "text",
    quickReplies: [
      "Show me products",
      "What's in my cart?",
      "Shipping policy",
      "Return policy",
      "Contact support",
    ],
  };
}

// ══════════════════════════════════════════════════════════════
//  OPENAI INTEGRATION  (swap engine by changing VITE_CHAT_ENGINE)
// ══════════════════════════════════════════════════════════════

export async function processOpenAIMessage(userText, { products, cart, cartTotal }) {
  const systemPrompt = `You are ShopBot, a helpful eCommerce assistant for an online store.
Current inventory (JSON): ${JSON.stringify(products.slice(0, 10))}
Current cart: ${JSON.stringify(cart)} — Total: $${cartTotal.toFixed(2)}

Rules:
1. Always respond in friendly, concise markdown.
2. When recommending products, include name, price, and a brief reason.
3. For policy questions use: 30-day returns, free shipping over $50, Visa/MC/PayPal/Apple Pay.
4. Never make up product data — use only what's in the inventory above.
5. If the user asks to add something to cart, tell them to click "Add to Cart" on the product card.`;

  const response = await axios.post(
    "https://api.openai.com/v1/chat/completions",
    {
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userText },
      ],
      max_tokens: 500,
      temperature: 0.7,
    },
    {
      headers: {
        Authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
    }
  );

  return {
    content: response.data.choices[0].message.content,
    type: "text",
  };
}

// ══════════════════════════════════════════════════════════════
//  UNIFIED DISPATCHER  (reads VITE_CHAT_ENGINE=openai|local)
// ══════════════════════════════════════════════════════════════

export async function sendMessage(text, context) {
  const engine = import.meta.env.VITE_CHAT_ENGINE || "local";
  if (engine === "openai" && import.meta.env.VITE_OPENAI_API_KEY) {
    return processOpenAIMessage(text, context);
  }
  // Simulate network delay for local engine
  await new Promise((r) => setTimeout(r, 600 + Math.random() * 600));
  return processLocalMessage(text, context);
}
