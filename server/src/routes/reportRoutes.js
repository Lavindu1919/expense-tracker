const router = require("express").Router();
const { getMonthlyReport } = require("../controllers/reportController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);
router.get("/monthly", getMonthlyReport);

module.exports = router;