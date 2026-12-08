const express = require("express");
const { body, validationResult } = require("express-validator");
const Book = require("../models/Book");
const Transaction = require("../models/Transaction");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// @route   GET /api/books
// @desc    List books with search, category filter, availability filter, pagination
router.get("/", protect, async (req, res) => {
  try {
    const { search, category, availability, page = 1, limit = 10 } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { author: { $regex: search, $options: "i" } },
        { isbn: { $regex: search, $options: "i" } },
      ];
    }
    if (category) query.category = category;
    if (availability === "available") query.availableCopies = { $gt: 0 };
    if (availability === "unavailable") query.availableCopies = { $lte: 0 };

    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.max(parseInt(limit), 1);

    const [books, total, categories] = await Promise.all([
      Book.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Book.countDocuments(query),
      Book.distinct("category"),
    ]);

    res.json({
      books,
      categories,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/books/:id
router.get("/:id", protect, async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });
    res.json(book);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/books
// @desc    Create a book (admin only)
router.post(
  "/",
  protect,
  authorize("admin"),
  [
    body("title").trim().notEmpty(),
    body("author").trim().notEmpty(),
    body("isbn").trim().notEmpty(),
    body("category").trim().notEmpty(),
    body("totalCopies").isInt({ min: 1 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const existing = await Book.findOne({ isbn: req.body.isbn });
      if (existing) return res.status(400).json({ message: "A book with this ISBN already exists" });

      const book = await Book.create({
        ...req.body,
        availableCopies: req.body.totalCopies,
      });
      res.status(201).json(book);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// @route   PUT /api/books/:id
// @desc    Update a book (admin only)
router.put("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    const issuedCount = book.totalCopies - book.availableCopies;

    if (req.body.totalCopies !== undefined) {
      if (req.body.totalCopies < issuedCount) {
        return res.status(400).json({
          message: `Cannot set total copies below ${issuedCount}, the number currently issued`,
        });
      }
      book.availableCopies = req.body.totalCopies - issuedCount;
      book.totalCopies = req.body.totalCopies;
    }

    const editable = ["title", "author", "isbn", "category", "publisher", "publishedYear", "rackLocation", "coverImageUrl", "description"];
    editable.forEach((field) => {
      if (req.body[field] !== undefined) book[field] = req.body[field];
    });

    await book.save();
    res.json(book);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   DELETE /api/books/:id
// @desc    Delete a book (admin only) -- blocked if copies are currently issued
router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    const activeLoan = await Transaction.findOne({ book: book._id, status: { $in: ["Issued", "Overdue"] } });
    if (activeLoan) {
      return res.status(400).json({ message: "Cannot delete a book with copies currently issued" });
    }

    await book.deleteOne();
    res.json({ message: "Book removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
