const MAKE_WEBHOOK = "https://hook.us1.make.com/dcgium7ecoo4xj5ueo6umgh2i759yl7a";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const response = await fetch(MAKE_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("Make.com error:", response.status, text);
      return res.status(502).json({ error: "Webhook rejected", status: response.status });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Proxy error:", err.message);
    return res.status(500).json({ error: "Proxy failed", message: err.message });
  }
}
