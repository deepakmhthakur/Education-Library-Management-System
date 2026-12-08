const express = require("express");
const { body, validationResult } = require("express-validator");
const Member = require("../models/Member");
const Transaction = require("../models/Transaction");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Derive the next ID from the highest one already issued rather than the document
// count -- deleting a member lowers the count and would otherwise regenerate an ID
// that is still taken, tripping the unique index on every later create.
const generateMembershipId = async () => {
  const last = await Member.findOne({ membershipId: /^LIB-\d+$/ })
    .sort({ membershipId: -1 })
    .select("membershipId")
    .lean();
  const lastNumber = last ? parseInt(last.membershipId.slice(4), 10) : 0;
  return `LIB-${String(lastNumber + 1).padStart(5, "0")}`;
};

// @route   GET /api/members
router.get("/", protect, async (req, res) => {
  try {
    const { search, status, branch, course, page = 1, limit = 10 } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { membershipId: { $regex: search, $options: "i" } },
      ];
    }
    if (status) query.status = status;
    if (branch) query.branch = branch;
    if (course) query.course = course;

    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.max(parseInt(limit), 1);

    const [members, total] = await Promise.all([
      Member.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Member.countDocuments(query),
    ]);

    res.json({ members, total, page: pageNum, pages: Math.ceil(total / limitNum) || 1 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/members/:id
router.get("/:id", protect, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) return res.status(404).json({ message: "Member not found" });

    const history = await Transaction.find({ member: member._id })
      .populate("book", "title author isbn")
      .sort({ createdAt: -1 });

    res.json({ member, history });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/members
router.post(
  "/",
  protect,
  [
    body("name").trim().notEmpty(),
    body("email").isEmail(),
    body("branch").isIn(["CSE", "ME", "MI", "CE", "EE"]).withMessage("Branch must be one of CSE, ME, MI, CE, EE"),
    body("course").isIn(["BTech", "Diploma"]).withMessage("Course must be BTech or Diploma"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const existing = await Member.findOne({ email: req.body.email });
      if (existing) return res.status(400).json({ message: "A member with this email already exists" });

      // Two members created at the same instant can pick the same ID; retry a few
      // times rather than failing the request outright.
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const membershipId = await generateMembershipId();
          const member = await Member.create({ ...req.body, membershipId });
          return res.status(201).json(member);
        } catch (err) {
          if (err.code === 11000 && err.keyPattern?.membershipId) continue;
          throw err;
        }
      }

      return res.status(500).json({ message: "Could not allocate a membership ID, please try again" });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// @route   PUT /api/members/:id
router.put(
  "/:id",
  protect,
  [
    body("branch").optional().isIn(["CSE", "ME", "MI", "CE", "EE"]).withMessage("Branch must be one of CSE, ME, MI, CE, EE"),
    body("course").optional().isIn(["BTech", "Diploma"]).withMessage("Course must be BTech or Diploma"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const member = await Member.findById(req.params.id);
      if (!member) return res.status(404).json({ message: "Member not found" });

      const editable = ["name", "email", "phone", "address", "status", "branch", "course"];
      editable.forEach((field) => {
        if (req.body[field] !== undefined) member[field] = req.body[field];
      });

      await member.save();
      res.json(member);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// @route   DELETE /api/members/:id
router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) return res.status(404).json({ message: "Member not found" });

    const activeLoan = await Transaction.findOne({ member: member._id, status: { $in: ["Issued", "Overdue"] } });
    if (activeLoan) {
      return res.status(400).json({ message: "Cannot delete a member with books currently on loan" });
    }

    await member.deleteOne();
    res.json({ message: "Member removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
