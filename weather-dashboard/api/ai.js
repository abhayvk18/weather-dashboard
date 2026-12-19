
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { question, weather } = req.body;

    if (!process.env.OPENROUTER_API_KEY) {
      return res.status(500).json({ error: "API key is missing" });
    }

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "google/gemini-3.5-flash-lite",
          messages: [
            {
              role: "system",
              content: "You are Atmosphere, a friendly weather assistant. Answer briefly using only the supplied weather data. Never invent weather information."
            },
            {
              role: "user",
              content: `Weather: ${JSON.stringify(weather)}. Question: ${question}`
            }
          ],
          max_tokens: 500
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "AI request failed"
      });
    }

    return res.status(200).json({
      answer: data.choices?.[0]?.message?.content || "No answer received."
    });

  } catch (error) {
    return res.status(500).json({
      error: "Server error"
    });
  }
}

