const Budget = require("../models/Budget");
const Category = require("../models/Category");
const Transaction = require("../models/Transaction");

// Adds spent / remaining / percentUsed / status to each budget
const attachSpending = async (budgets, userId, month, year) => {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const totals = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        type: "expense",
        date: { $gte: start, $lt: end },
        category: { $in: budgets.map((b) => b.category._id || b.category) },
      },
    },
    { $group: { _id: "$category", spent: { $sum: "$amount" } } },
  ]);

  const spentMap = new Map(totals.map((t) => [String(t._id), t.spent]));

  return budgets.map((b) => {
    const catId = String(b.category._id || b.category);
    const spent = spentMap.get(catId) || 0;
    const percentUsed = Math.round((spent / b.limitAmount) * 100);
    const status = percentUsed >= 100 ? "exceeded" : percentUsed >= 80 ? "warning" : "ok";
    return {
      ...b.toObject(),
      spent,
      remaining: b.limitAmount - spent,
      percentUsed,
      status,
    };
  });
};

const parsePeriod = (month, year) => {
  const m = Number(month);
  const y = Number(year);
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y)) return null;
  return { m, y };
};

// POST /api/budgets
exports.createBudget = async (req, res, next) => {
  try {
    const { category, limitAmount, month, year } = req.body;
    if (!category || !limitAmount || !month || !year)
      return res.status(400).json({ message: "Category, limitAmount, month and year are required" });

    const period = parsePeriod(month, year);
    if (!period) return res.status(400).json({ message: "Invalid month or year" });

    const cat = await Category.findById(category);
    const visible = cat && (cat.isDefault || cat.user?.equals(req.user._id));
    if (!visible || cat.type !== "expense")
      return res.status(400).json({ message: "Budgets can only be set on your expense categories" });

    const budget = await Budget.create({
      user: req.user._id,
      category,
      limitAmount,
      month: period.m,
      year: period.y,
    });
    res.status(201).json(budget);
  } catch (err) {
    next(err);
  }
};

// GET /api/budgets?month=12&year=2026  (defaults to the current month)
exports.getBudgets = async (req, res, next) => {
  try {
    const now = new Date();
    const period = parsePeriod(req.query.month || now.getMonth() + 1, req.query.year || now.getFullYear());
    if (!period) return res.status(400).json({ message: "Invalid month or year" });

    const budgets = await Budget.find({
      user: req.user._id,
      month: period.m,
      year: period.y,
    }).populate("category", "name icon color");

    const result = await attachSpending(budgets, req.user._id, period.m, period.y);
    res.status(200).json({ month: period.m, year: period.y, count: result.length, budgets: result });
  } catch (err) {
    next(err);
  }
};

// GET /api/budgets/:id
exports.getBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id })
      .populate("category", "name icon color");
    if (!budget) return res.status(404).json({ message: "Budget not found" });

    const [result] = await attachSpending([budget], req.user._id, budget.month, budget.year);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

// PUT /api/budgets/:id  (only the limit can change)
exports.updateBudget = async (req, res, next) => {
  try {
    const { limitAmount } = req.body;
    if (limitAmount === undefined)
      return res.status(400).json({ message: "limitAmount is required" });

    const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });
    if (!budget) return res.status(404).json({ message: "Budget not found" });

    budget.limitAmount = limitAmount;
    await budget.save();
    res.status(200).json(budget);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/budgets/:id
exports.deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!budget) return res.status(404).json({ message: "Budget not found" });
    res.status(200).json({ message: "Budget deleted" });
  } catch (err) {
    next(err);
  }
};