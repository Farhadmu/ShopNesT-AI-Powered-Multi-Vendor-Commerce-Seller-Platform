// Thin wrapper around the Anthropic Messages API.
// If ANTHROPIC_API_KEY is not set, callers should fall back to mock responses
// so the app remains demoable without a key (see aiController.js).

const callClaude = async ({ system, messages, maxTokens = 800 }) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    const err = new Error("ANTHROPIC_API_KEY not configured");
    err.code = "NO_API_KEY";
    throw err;
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: maxTokens,
      system,
      messages,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Anthropic API error (${response.status}): ${text}`);
  }

  const data = await response.json();
  const textBlock = data.content?.find((b) => b.type === "text");
  return textBlock?.text || "";
};

module.exports = { callClaude };
