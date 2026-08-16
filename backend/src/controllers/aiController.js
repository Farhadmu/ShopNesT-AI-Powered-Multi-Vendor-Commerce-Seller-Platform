const { callClaude } = require("../utils/aiService");
const prisma = require("../lib/prisma");

const hasKey = () => !!process.env.ANTHROPIC_API_KEY;

// @route POST /api/ai/chat — AI shopping assistant (§9)
const chat = async (req, res, next) => {
  try {
    const { message, conversationId } = req.body;
    if (!message) return res.status(400).json({ success: false, message: "message is required" });

    let convo = conversationId
      ? await prisma.aiConversation.findUnique({ where: { id: conversationId } })
      : null;

    if (!convo) convo = await prisma.aiConversation.create({ data: { userId: req.user.id, messages: [] } });

    const messages = [...(convo.messages || []), { role: "user", content: message, at: new Date().toISOString() }];

    let reply;
    if (hasKey()) {
      reply = await callClaude({
        system:
          "You are ShopNest's AI shopping assistant. Help the user find products by asking clarifying " +
          "questions about budget, use case, and preferences, then give concise, concrete recommendations. " +
          "Keep replies short and conversational.",
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      });
    } else {
      reply =
        "(Demo mode — connect ANTHROPIC_API_KEY for real AI replies) " +
        `Got it — you're looking for help with: "${message}". What's your budget, and is this mainly for work, gaming, or everyday use?`;
    }

    messages.push({ role: "assistant", content: reply, at: new Date().toISOString() });
    await prisma.aiConversation.update({ where: { id: convo.id }, data: { messages } });

    res.status(200).json({ success: true, data: { conversationId: convo.id, reply } });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/ai/recommend — personalized recommendations (§10)
const recommend = async (req, res, next) => {
  try {
    // Simple heuristic recommender using wishlist/category signals as a baseline.
    // Swap in a real embeddings/vector-search pipeline for production (see §40 AI architecture).
    const { category, limit = 8 } = req.body;
    const where = { isActive: true, status: "APPROVED" };
    if (category) where.categoryId = category;

    const products = await prisma.product.findMany({
      where,
      orderBy: [{ salesCount: "desc" }, { rating: "desc" }],
      take: Number(limit),
    });

    res.status(200).json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/ai/product-description — AI content generator (§23)
const generateProductContent = async (req, res, next) => {
  try {
    const { productName, category, features } = req.body;
    if (!productName) return res.status(400).json({ success: false, message: "productName is required" });

    if (!hasKey()) {
      return res.status(200).json({
        success: true,
        demo: true,
        data: {
          description: `(Demo mode) ${productName} is a high-quality ${category || "product"} built for everyday use. Add your ANTHROPIC_API_KEY to generate real AI copy.`,
          shortDescription: `${productName} — reliable and great value.`,
          seoTitle: `Buy ${productName} Online | ShopNest`,
          seoDescription: `Shop ${productName} at the best price on ShopNest.`,
          tags: [category || "general", "new", "trending"].filter(Boolean),
          highlights: features ? features.split(",").map((f) => f.trim()) : [],
        },
      });
    }

    const prompt = `Generate e-commerce product content as strict JSON only (no markdown, no preamble) with keys:
description (2-3 sentences), shortDescription (1 sentence), seoTitle, seoDescription, tags (array of 5 strings), highlights (array of 3-5 strings).
Product name: ${productName}
Category: ${category || "N/A"}
Key features: ${features || "N/A"}`;

    const raw = await callClaude({
      system: "You are an e-commerce copywriting assistant. Respond with ONLY valid JSON, nothing else.",
      messages: [{ role: "user", content: prompt }],
    });

    let parsed;
    try {
      parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    } catch {
      parsed = { description: raw };
    }

    res.status(200).json({ success: true, data: parsed });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/ai/review-summary — AI review summarization (§12)
const reviewSummary = async (req, res, next) => {
  try {
    const { productId } = req.body;
    if (!productId) return res.status(400).json({ success: false, message: "productId is required" });

    const reviews = await prisma.review.findMany({ where: { productId, status: "VISIBLE" }, take: 50 });
    if (reviews.length === 0) {
      return res.status(200).json({ success: true, data: { overall: "No reviews yet", positive: [], negative: [] } });
    }

    if (!hasKey()) {
      const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
      return res.status(200).json({
        success: true,
        demo: true,
        data: {
          overall: avg >= 4 ? "Mostly Positive" : avg >= 3 ? "Mixed" : "Mostly Negative",
          positive: ["(Demo mode) Add ANTHROPIC_API_KEY for a real AI-generated summary"],
          negative: [],
        },
      });
    }

    const reviewText = reviews.map((r) => `Rating ${r.rating}/5: ${r.comment}`).join("\n");
    const prompt = `Summarize these product reviews as strict JSON only with keys: overall (short phrase), positive (array of up to 4 short bullet points), negative (array of up to 4 short bullet points).\n\nReviews:\n${reviewText}`;

    const raw = await callClaude({
      system: "You summarize customer reviews neutrally and concisely. Respond with ONLY valid JSON.",
      messages: [{ role: "user", content: prompt }],
    });

    let parsed;
    try {
      parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    } catch {
      parsed = { overall: raw };
    }

    res.status(200).json({ success: true, data: parsed });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/ai/compare — product comparison (§13)
const compareProducts = async (req, res, next) => {
  try {
    const { productIds } = req.body;
    if (!productIds || productIds.length < 2) {
      return res.status(400).json({ success: false, message: "At least 2 productIds required" });
    }

    const products = await prisma.product.findMany({ where: { id: { in: productIds } } });

    if (!hasKey()) {
      return res.status(200).json({
        success: true,
        demo: true,
        data: { summary: "(Demo mode) Add ANTHROPIC_API_KEY for an AI-generated neutral comparison.", products },
      });
    }

    const prompt = `Compare these products neutrally for a shopper, focusing on price, rating, and specs. Respond in 3-4 short sentences, no markdown headers.\n\n${JSON.stringify(
      products.map((p) => ({ title: p.title, price: p.price, rating: p.rating, specs: p.specifications }))
    )}`;

    const summary = await callClaude({
      system: "You are a neutral product comparison assistant for an e-commerce site.",
      messages: [{ role: "user", content: prompt }],
    });

    res.status(200).json({ success: true, data: { summary, products } });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/ai/pricing — AI pricing assistant (§25)
const pricingSuggestion = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    // Baseline heuristic using internal signals only (per SRS §25 — no external scraping required)
    const demandScore = product.salesCount - product.viewCount * 0.01;
    let suggestedMin = product.price * 0.92;
    let suggestedMax = product.price * 0.98;
    let reason = "Stable demand — minor discount suggested to stay competitive.";

    if (demandScore > 50) {
      suggestedMin = product.price * 0.98;
      suggestedMax = product.price * 1.05;
      reason = "High demand relative to views — room to hold or slightly raise price.";
    } else if (product.stock > 100 && product.salesCount < 5) {
      suggestedMin = product.price * 0.8;
      suggestedMax = product.price * 0.9;
      reason = "High inventory with low sales velocity — larger discount recommended to move stock.";
    }

    res.status(200).json({
      success: true,
      data: {
        currentPrice: product.price,
        suggestedMin: Math.round(suggestedMin),
        suggestedMax: Math.round(suggestedMax),
        reason,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/ai/visual-search — (§11)
// NOTE: Real image-similarity search needs an embeddings/vector-index pipeline
// (e.g. CLIP embeddings + a vector DB, or Postgres + pgvector). This stub
// returns closest matches by category/tag text overlap so the endpoint is
// wired end-to-end; swap in a real image model when ready.
const visualSearch = async (req, res, next) => {
  try {
    const { category, tags = [] } = req.body;
    const where = { isActive: true, status: "APPROVED" };
    if (category) where.categoryId = category;
    if (tags.length) where.tags = { hasSome: tags };

    const products = await prisma.product.findMany({ where, take: 12 });

    res.status(200).json({
      success: true,
      note: "Visual search is running on tag/category matching in this scaffold. Wire in an image embedding model (or pgvector) for true visual similarity.",
      data: products,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  chat,
  recommend,
  generateProductContent,
  reviewSummary,
  compareProducts,
  pricingSuggestion,
  visualSearch,
};
