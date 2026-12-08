const express = require("express");
const Book = require("../models/Book");
const Member = require("../models/Member");
const Transaction = require("../models/Transaction");
const { protect } = require("../middleware/auth");

const router = express.Router();

// @route   GET /api/dashboard/stats
router.get("/stats", protect, async (req, res) => {
  try {
    await Transaction.updateMany(
      { status: "Issued", dueDate: { $lt: new Date() } },
      { $set: { status: "Overdue" } }
    );

    const [
      totalBooks,
      totalCopies,
      totalMembers,
      activeMembers,
      issuedCount,
      overdueCount,
      fineAgg,
      recentTransactions,
      categoryBreakdown,
    ] = await Promise.all([
      Book.countDocuments(),
      Book.aggregate([{ $group: { _id: null, sum: { $sum: "$totalCopies" } } }]),
      Member.countDocuments(),
      Member.countDocuments({ status: "Active" }),
      Transaction.countDocuments({ status: { $in: ["Issued", "Overdue"] } }),
      Transaction.countDocuments({ status: "Overdue" }),
      Member.aggregate([{ $group: { _id: null, sum: { $sum: "$outstandingFine" } } }]),
      Transaction.find()
        .populate("book", "title")
        .populate("member", "name")
        .sort({ createdAt: -1 })
        .limit(5),
      Book.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    ]);

    res.json({
      totalBooks,
      totalCopies: totalCopies[0]?.sum || 0,
      totalMembers,
      activeMembers,
      issuedCount,
      overdueCount,
      outstandingFines: fineAgg[0]?.sum || 0,
      recentTransactions,
      categoryBreakdown,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
