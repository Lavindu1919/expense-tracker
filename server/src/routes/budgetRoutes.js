const router = require("express").Router();
const b = require("../controllers/budgetController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.route("/").get(b.getBudgets).post(b.createBudget);
router.route("/:id").get(b.getBudget).put(b.updateBudget).delete(b.deleteBudget);

module.exports = router;