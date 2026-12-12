const router = require("express").Router();
const t = require("../controllers/transactionController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

router.use(protect);

router.route("/")
  .get(t.getTransactions)
  .post(upload.single("receipt"), t.createTransaction);

router.route("/:id")
  .get(t.getTransaction)
  .put(upload.single("receipt"), t.updateTransaction)
  .delete(t.deleteTransaction);

module.exports = router;