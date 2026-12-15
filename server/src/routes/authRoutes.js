const router = require("express").Router();
const {
  register,
  login,
  getMe,
  updateMe,
  updatePassword,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);
router.put("/password", protect, updatePassword);

module.exports = router;
