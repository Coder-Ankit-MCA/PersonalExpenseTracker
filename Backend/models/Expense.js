const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  title: { type: String, required: true },
  amount: { type: Number, required: true },
  category: { type: String, required: true }, // Food, Travel, etc.
  date: { type: Date, default: Date.now },
  notes: { type: String }
});

module.exports = mongoose.model("Expense", expenseSchema);
