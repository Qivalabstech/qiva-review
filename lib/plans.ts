// Edit prices and limits here. They show on the landing page.
export const PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: "₹799",
    period: "per month",
    features: ["1 location", "Up to 15 table QR codes", "Voice reviews with AI tidy", "Live Save the Table alerts on dashboard", "Weekly AI digest"],
  },
  {
    id: "pro",
    name: "Pro",
    price: "₹1,499",
    period: "per month",
    featured: true,
    features: ["Everything in Starter", "Up to 60 table QR codes", "WhatsApp alerts to the manager", "AI replies to Google reviews", "Priority WhatsApp support"],
  },
  {
    id: "chain",
    name: "Multi-outlet",
    price: "Talk to us",
    period: "",
    features: ["Several locations under one login", "Outlet comparison", "QivaPOS integration", "Onboarding and printed standees"],
  },
];

export const SALES_WHATSAPP = "919999999999"; // your sales number, country code first, digits only
export const TRIAL_DAYS = 14;
