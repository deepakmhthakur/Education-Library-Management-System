const express = require("express");
const { body, validationResult } = require("express-validator");
const Transaction = require("../models/Transaction");
const Book = require("../models/Book");
const Member = require("../models/Member");
const { protect } = require("../middleware/auth");

const router = express.Router();

const FINE_PER_DAY = Number(process.env.FINE_PER_DAY) || 1;
const LOAN_PERIOD_DAYS = Number(process.env.LOAN_PERIOD_DAYS) || 14;

const calcFine = (dueDate, returnDate = new Date()) => {
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysLate = Math.floor((returnDate - dueDate) / msPerDay);
  return daysLate > 0 ? daysLate * FINE_PER_DAY : 0;
};

// @route   GET /api/transactions
// @desc    List transactions, filterable by status/member/book, paginated
router.get("/", protect, async (req, res) => {
  try {
    const { status, member, book, page = 1, limit = 10 } = req.query;

    const query = {};
    if (status) query.status = status;
    if (member) query.member = member;
    if (book) query.book = book;

    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.max(parseInt(limit), 1);

    // Mark anything past due as Overdue on the fly
    await Transaction.updateMany(
      { status: "Issued", dueDate: { $lt: new Date() } },
      { $set: { status: "Overdue" } }
    );

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .populate("book", "title author isbn coverImageUrl")
        .populate("member", "name email membershipId")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Transaction.countDocuments(query),
    ]);

    res.json({ transactions, total, page: pageNum, pages: Math.ceil(total / limitNum) || 1 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/transactions/issue
// @desc    Issue a book to a member
router.post(
  "/issue",
  protect,
  [body("bookId").notEmpty(), body("memberId").notEmpty()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { bookId, memberId } = req.body;

      const [book, member] = await Promise.all([
        Book.findById(bookId),
        Member.findById(memberId),
      ]);

      if (!book) return res.status(404).json({ message: "Book not found" });
      if (!member) return res.status(404).json({ message: "Member not found" });
      if (book.availableCopies < 1) return res.status(400).json({ message: "No copies available to issue" });
      if (member.status !== "Active") return res.status(400).json({ message: "Member is not active" });
      if (member.outstandingFine > 0) {
        return res.status(400).json({ message: "Member has an outstanding fine. Please clear it before issuing more books." });
      }

      const activeLoansForMember = await Transaction.countDocuments({
        member: member._id,
        status: { $in: ["Issued", "Overdue"] },
      });
      if (activeLoansForMember >= 5) {
        return res.status(400).json({ message: "Member has reached the maximum of 5 books on loan" });
      }

      const alreadyHasCopy = await Transaction.findOne({
        book: book._id,
        member: member._id,
        status: { $in: ["Issued", "Overdue"] },
      });
      if (alreadyHasCopy) {
        return res.status(400).json({ message: "This member already has a copy of this book on loan" });
      }

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + LOAN_PERIOD_DAYS);

      const transaction = await Transaction.create({
        book: book._id,
        member: member._id,
        issuedBy: req.user._id,
        dueDate,
      });

      book.availableCopies -= 1;
      await book.save();

      const populated = await transaction.populate([
        { path: "book", select: "title author isbn" },
        { path: "member", select: "name email membershipId" },
      ]);

      res.status(201).json(populated);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// @route   POST /api/transactions/:id/return
// @desc    Return a book, calculating any overdue fine
router.post("/:id/return", protect, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id).populate("book").populate("member");
    if (!transaction) return res.status(404).json({ message: "Transaction not found" });
    if (transaction.status === "Returned") {
      return res.status(400).json({ message: "This book has already been returned" });
    }

    const returnDate = new Date();
    const fine = calcFine(transaction.dueDate, returnDate);

    transaction.status = "Returned";
    transaction.returnDate = returnDate;
    transaction.returnedTo = req.user._id;
    transaction.fineAmount = fine;
    await transaction.save();

    transaction.book.availableCopies += 1;
    await transaction.book.save();

    if (fine > 0) {
      transaction.member.outstandingFine += fine;
      await transaction.member.save();
    }

    res.json(transaction);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/transactions/:id/pay-fine
// @desc    Mark a transaction's fine as paid and reduce the member's outstanding balance
router.post("/:id/pay-fine", protect, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id).populate("member");
    if (!transaction) return res.status(404).json({ message: "Transaction not found" });
    if (transaction.finePaid || transaction.fineAmount === 0) {
      return res.status(400).json({ message: "No unpaid fine on this transaction" });
    }

    transaction.finePaid = true;
    await transaction.save();

    transaction.member.outstandingFine = Math.max(0, transaction.member.outstandingFine - transaction.fineAmount);
    await transaction.member.save();

    res.json(transaction);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
