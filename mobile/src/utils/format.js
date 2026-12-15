const SYMBOLS = {
  LKR: "Rs.",
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
};

export const currencySymbol = (currency = "LKR") =>
  SYMBOLS[String(currency || "LKR").toUpperCase()] || `${currency} `;

export const money = (n, currency = "LKR") =>
  `${currencySymbol(currency)} ${Number(n || 0).toLocaleString()}`.trim();

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
