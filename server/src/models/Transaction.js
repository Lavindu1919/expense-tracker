const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    type: { type: String, enum: ["income", "expense"], required: true },
    amount: { type: Number, required: true, min: [0.01, "Amount must be greater than 0"] },
    date: { type: Date, default: Date.now },
    note: { type: String, trim: true, maxlength: 200 },
    paymentMethod: { type: String, enum: ["cash", "card", "online"], default: "cash" },
    receiptUrl: { type: String, default: null },
    receiptPublicId: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);