const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
    member: { type: mongoose.Schema.Types.ObjectId, ref: "Member", required: true },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    returnedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    returnDate: { type: Date },
    status: {
      type: String,
      enum: ["Issued", "Returned", "Overdue"],
      default: "Issued",
    },
    fineAmount: { type: Number, default: 0, min: 0 },
    finePaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

transactionSchema.index({ member: 1, status: 1 });
transactionSchema.index({ book: 1, status: 1 });

module.exports = mongoose.model("Transaction", transactionSchema);
