const Transaction = require("../models/Transaction");

// Income / expense totals for a date range
const getTotals = async (userId, start, end) => {
  const rows = await Transaction.aggregate([
    { $match: { user: userId, date: { $gte: start, $lt: end } } },
    { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);
  const get = (type) => rows.find((r) => r._id === type) || { total: 0, count: 0 };
  return {
    income: get("income").total,
    expense: get("expense").total,
    count: get("income").count + get("expense").count,
  };
};

// GET /api/reports/monthly?month=12&year=2026  (defaults to the current month)
exports.getMonthlyReport = async (req, res, next) => {
  try {
    const now = new Date();
    const month = Number(req.query.month || now.getMonth() + 1);
    const year = Number(req.query.year || now.getFullYear());
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year))
      return res.status(400).json({ message: "Invalid month or year" });

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);
    const prevStart = new Date(year, month - 2, 1);

    // One aggregation, three result sets, using $facet
    const [facets] = await Transaction.aggregate([
      { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
      {
        $facet: {
          byCategory: [
            {
              $group: {
                _id: { category: "$category", type: "$type" },
                total: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
            {
              $lookup: {
                from: "categories",
                localField: "_id.category",
                foreignField: "_id",
                as: "cat",
              },
            },
            { $unwind: "$cat" },
            {
              $project: {
                _id: 0,
                categoryId: "$_id.category",
                type: "$_id.type",
                name: "$cat.name",
                color: "$cat.color",
                icon: "$cat.icon",
                total: 1,
                count: 1,
              },
            },
            { $sort: { total: -1 } },
          ],
          daily: [
            {
              $group: {
                _id: { $dayOfMonth: { date: "$date", timezone: "Asia/Colombo" } },
                income: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } },
                expense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
              },
            },
            { $project: { _id: 0, day: "$_id", income: 1, expense: 1 } },
            { $sort: { day: 1 } },
          ],
        },
      },
    ]);

    const [current, previous] = await Promise.all([
      getTotals(req.user._id, start, end),
      getTotals(req.user._id, prevStart, start),
    ]);

    const expenseCategories = facets.byCategory.filter((c) => c.type === "expense");
    const incomeCategories = facets.byCategory.filter((c) => c.type === "income");
    const withPercent = (list, total) =>
      list.map((c) => ({
        ...c,
        percent: total > 0 ? Math.round((c.total / total) * 100) : 0,
      }));

    const expenseChange =
      previous.expense > 0
        ? Math.round(((current.expense - previous.expense) / previous.expense) * 100)
        : null;

    res.status(200).json({
      month,
      year,
      totalIncome: current.income,
      totalExpense: current.expense,
      balance: current.income - current.expense,
      transactionCount: current.count,
      expenseByCategory: withPercent(expenseCategories, current.expense),
      incomeByCategory: withPercent(incomeCategories, current.income),
      daily: facets.daily,
      comparison: {
        previousExpense: previous.expense,
        previousIncome: previous.income,
        expenseChangePercent: expenseChange, // null if there was no spending last month
      },
    });
  } catch (err) {
    next(err);
  }
};