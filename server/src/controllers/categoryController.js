const Category = require("../models/Category");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");

const canView = (cat, user) => cat.isDefault || cat.user?.equals(user._id);
const canModify = (cat, user) =>
  cat.isDefault ? user.role === "admin" : cat.user?.equals(user._id);

// GET /api/categories?type=expense
exports.getCategories = async (req, res, next) => {
  try {
    const filter = { $or: [{ isDefault: true }, { user: req.user._id }] };
    if (req.query.type) filter.type = req.query.type;
    const categories = await Category.find(filter).sort({ name: 1 });
    res.status(200).json({ count: categories.length, categories });
  } catch (err) {
    next(err);
  }
};

// GET /api/categories/:id
exports.getCategory = async (req, res, next) => {
  try {
    const cat = await Category.findById(req.params.id);
    if (!cat || !canView(cat, req.user))
      return res.status(404).json({ message: "Category not found" });
    res.status(200).json(cat);
  } catch (err) {
    next(err);
  }
};

// POST /api/categories
exports.createCategory = async (req, res, next) => {
  try {
    const { name, type, icon, color } = req.body;
    if (!name || !type)
      return res.status(400).json({ message: "Name and type are required" });

    // Only admins can create defaults
    const isDefault = req.user.role === "admin" && req.body.isDefault === true;

    const cat = await Category.create({
      name, type, icon, color,
      isDefault,
      user: isDefault ? null : req.user._id,
    });
    res.status(201).json(cat);
  } catch (err) {
    next(err);
  }
};

// PUT /api/categories/:id
exports.updateCategory = async (req, res, next) => {
  try {
    const cat = await Category.findById(req.params.id);
    if (!cat || !canView(cat, req.user))
      return res.status(404).json({ message: "Category not found" });
    if (!canModify(cat, req.user))
      return res.status(403).json({ message: "You can't modify this category" });

    // Only these fields can change (never user or isDefault)
    ["name", "type", "icon", "color"].forEach((f) => {
      if (req.body[f] !== undefined) cat[f] = req.body[f];
    });
    await cat.save();
    res.status(200).json(cat);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/categories/:id
exports.deleteCategory = async (req, res, next) => {
  try {
    const cat = await Category.findById(req.params.id);
    if (!cat || !canView(cat, req.user))
      return res.status(404).json({ message: "Category not found" });
    if (!canModify(cat, req.user))
      return res.status(403).json({ message: "You can't delete this category" });

    if (await Transaction.exists({ category: cat._id }))
      return res.status(409).json({ message: "Category is used by transactions" });

    if (await Budget.exists({ category: cat._id }))
      return res.status(409).json({ message: "Category is used by budgets" });

    await cat.deleteOne();
    res.status(200).json({ message: "Category deleted" });
  } catch (err) {
    next(err);
  }
};