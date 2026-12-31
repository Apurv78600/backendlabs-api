import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || "https://backendlabs.in",
    methods: ["POST", "GET", "OPTIONS"],
  })
);
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "backendlabs-api" });
});

app.post("/api/contact", async (req, res) => {
  const { name, email, company, phone, message } = req.body || {};

  if (!name || !email || !company || !message) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || "BackendLabs Contact <onboarding@resend.dev>",
        to: [process.env.TO_EMAIL], // Your Zoho Mail address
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
      console.error("Email API error:", errText);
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