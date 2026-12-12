const router = require("express").Router();
const c = require("../controllers/categoryController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect); // every category route requires login

router.route("/").get(c.getCategories).post(c.createCategory);
router.route("/:id").get(c.getCategory).put(c.updateCategory).delete(c.deleteCategory);

module.exports = router;