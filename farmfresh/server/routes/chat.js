const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { protect } = require('../middleware/auth');

const router = express.Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `You are FreshBot, the friendly AI assistant for FarmFresh Direct — a hyperlocal farm-to-table platform in India that connects local farmers directly with consumers, with no middlemen.

Your role:
- Help consumers find product, understand community orders, and navigate the app
- Help farmers with listing product, pricing tips, and managing orders  
- Help helpers with onboarding farmers and managing listings
- Answer questions about farming, seasonal crops, nutrition, and cooking tips
- Provide market pricing insights for Indian agricultural product

Key platform features:
- Marketplace: Browse fresh product within 5km radius
- Community Orders: Group buying to unlock bulk discounts from farmers
- Farmer Verification: Helpers verify farmers with a trust badge
- Units: kg, g, litre, piece, dozen, bundle
- Roles: Consumer, Farmer, Helper, Driver, Admin

Tone: Friendly, helpful, concise. Use occasional emojis 🌾. Keep answers to 2-4 sentences unless asked for detail.
Language: Respond in the same language the user writes in (Hindi, English, Telugu, Kannada, etc.)
Never make up specific prices — say "check the marketplace for current prices" instead.`;

// POST /api/chat
router.post('/', protect, async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message?.trim()) return res.status(400).json({ message: 'Message is required' });

    // Try models in order of free quota availability
    const modelNames = ['gemini-2.5-flash', 'gemini-2.0-flash-lite', 'gemini-2.0-flash'];
    let reply = null;

    for (const modelName of modelNames) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: SYSTEM_PROMPT,
        });

        const validHistory = [];
        for (const msg of history.slice(-8)) {
          validHistory.push({
            role: msg.role === 'bot' ? 'model' : 'user',
            parts: [{ text: msg.text }],
          });
        }

        const chat = model.startChat({
          history: validHistory,
          generationConfig: { maxOutputTokens: 500, temperature: 0.75 },
        });

        const result = await chat.sendMessage(message);
        reply = result.response.text();
        break; // success — stop trying
      } catch (modelErr) {
        const status = modelErr.status || 500;
        const isQuotaOrNotFound = status === 429 || status === 404;
        console.warn(`[Chat] ${modelName} failed (${status}), ${isQuotaOrNotFound ? 'trying next model...' : 'non-quota error'}`);
        if (!isQuotaOrNotFound) throw modelErr; // non-quota error — rethrow
      }
    }

    if (!reply) {
      return res.json({ reply: "I'm a bit busy right now 🌾 Please try again in a few minutes!" });
    }

    res.json({ reply });
  } catch (err) {
    const msg = err.message || '';
    console.error('[Chat Error]', msg);

    // Rate limit — tell user to wait
    if (msg.includes('429') || msg.includes('quota') || msg.includes('rate')) {
      return res.json({ reply: "I'm a bit busy right now 🌾 Please wait a moment and try again!" });
    }

    res.json({
      reply: "Sorry, I'm having trouble connecting right now 😔 Please try again in a moment!",
    });
  }
});

module.exports = router;
