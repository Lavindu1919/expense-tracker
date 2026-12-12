const Transaction = require("../models/Transaction");
const Category = require("../models/Category");
const { uploadReceipt, deleteReceipt } = require("../utils/cloudinaryUpload");

// The category must be visible to this user and match the transaction type
const getValidCategory = async (id, user, type) => {
  const cat = await Category.findById(id);
  if (!cat || !(cat.isDefault || cat.user?.equals(user._id))) return null;
  if (type && cat.type !== type) return null;
  return cat;
};

// POST /api/transactions  (multipart/form-data, file field: "receipt")
exports.createTransaction = async (req, res, next) => {
  let uploaded = null;
  try {
    const { amount, type, category, date, note, paymentMethod } = req.body;
    if (!amount || !type || !category)
      return res.status(400).json({ message: "Amount, type and category are required" });

    if (!(await getValidCategory(category, req.user, type)))
      return res.status(400).json({ message: "Invalid category for this transaction type" });

    if (req.file) uploaded = await uploadReceipt(req.file.buffer);

    const tx = await Transaction.create({
      user: req.user._id,
      category, type, amount, date, note, paymentMethod,
      receiptUrl: uploaded ? uploaded.secure_url : null,
      receiptPublicId: uploaded ? uploaded.public_id : null,
    });
    res.status(201).json(tx);
  } catch (err) {
    if (uploaded) await deleteReceipt(uploaded.public_id); // no orphan images
    next(err);
  }
};

// GET /api/transactions?type=&category=&month=&year=&page=&limit=
exports.getTransactions = async (req, res, next) => {
  try {
    const { type, category, month, year, page = 1, limit = 20 } = req.query;
    const filter = { user: req.user._id };
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (month && year) {
      filter.date = {
        $gte: new Date(Number(year), Number(month) - 1, 1),
        $lt: new Date(Number(year), Number(month), 1),
      };
    }

    const lim = Math.min(Number(limit) || 20, 100);
    const skip = (Math.max(Number(page), 1) - 1) * lim;

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate("category", "name type icon color")
        .sort({ date: -1 })
        .skip(skip)
        .limit(lim),
      Transaction.countDocuments(filter),
    ]);

    res.status(200).json({ total, page: Number(page), pages: Math.ceil(total / lim), transactions });
  } catch (err) {
    next(err);
  }
};

// GET /api/transactions/:id
exports.getTransaction = async (req, res, next) => {
  try {
    const tx = await Transaction.findOne({ _id: req.params.id, user: req.user._id })
      .populate("category", "name type icon color");
    if (!tx) return res.status(404).json({ message: "Transaction not found" });
    res.status(200).json(tx);
  } catch (err) {
    next(err);
  }
};

// PUT /api/transactions/:id
exports.updateTransaction = async (req, res, next) => {
  let uploaded = null;
  try {
    const tx = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
    if (!tx) return res.status(404).json({ message: "Transaction not found" });

    const newType = req.body.type ?? tx.type;
    const newCategory = req.body.category ?? tx.category;
    if (req.body.type || req.body.category) {
      if (!(await getValidCategory(newCategory, req.user, newType)))
        return res.status(400).json({ message: "Invalid category for this transaction type" });
    }

    ["amount", "type", "category", "date", "note", "paymentMethod"].forEach((f) => {
      if (req.body[f] !== undefined) tx[f] = req.body[f];
    });

    let oldPublicId = null;
    if (req.file) {
      uploaded = await uploadReceipt(req.file.buffer);
      oldPublicId = tx.receiptPublicId;
      tx.receiptUrl = uploaded.secure_url;
      tx.receiptPublicId = uploaded.public_id;
    }

    await tx.save();
    await deleteReceipt(oldPublicId); // remove the replaced receipt only after saving
    res.status(200).json(tx);
  } catch (err) {
    if (uploaded) await deleteReceipt(uploaded.public_id);
    next(err);
  }
};

// DELETE /api/transactions/:id
exports.deleteTransaction = async (req, res, next) => {
  try {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!tx) return res.status(404).json({ message: "Transaction not found" });
    await deleteReceipt(tx.receiptPublicId);
    res.status(200).json({ message: "Transaction deleted" });
  } catch (err) {
    next(err);
  }
};