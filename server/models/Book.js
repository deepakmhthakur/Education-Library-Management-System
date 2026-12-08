const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    author: { type: String, required: true, trim: true, index: true },
    isbn: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, trim: true },
    publisher: { type: String, trim: true },
    publishedYear: { type: Number },
    rackLocation: { type: String, trim: true }, // e.g. "A3-12"
    coverImageUrl: { type: String, trim: true },
    description: { type: String, trim: true },
    totalCopies: { type: Number, required: true, min: 1, default: 1 },
    availableCopies: { type: Number, required: true, min: 0, default: 1 },
  },
  { timestamps: true }
);

bookSchema.index({ title: "text", author: "text", category: "text", isbn: "text" });

bookSchema.virtual("status").get(function () {
  return this.availableCopies > 0 ? "Available" : "All copies issued";
});

bookSchema.set("toJSON", { virtuals: true });
bookSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Book", bookSchema);
