import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = (process.env.ALLOWED_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // Allow curl/server-to-server requests with no Origin header
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods: ["POST", "GET", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "backendlabs-api" });
});

app.post("/api/contact", async (req, res) => {
  const { name, email, company, phone, message } = req.body || {};
  if (!name || !email || !company || !message) {
    return res.status(400).json({ error: "Missing required fields." });
  }
  if (!process.env.RESEND_API_KEY || !process.env.TO_EMAIL) {
    return res.status(500).json({ error: "Server email env vars not configured." });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || "BackendLabs <onboarding@resend.dev>",
        to: [process.env.TO_EMAIL],
        reply_to: email,
        subject: `New DPDP Lead: ${company} (${name})`,
        text: [
          `Name: ${name}`,
          `Work Email: ${email}`,
          `Company: ${company}`,
          `Phone: ${phone || "Not provided"}`,
          "",
          "Message:",
          message,
        ].join("\n"),
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Resend API error:", errText);
      return res.status(502).json({ error: "Failed to send email." });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
