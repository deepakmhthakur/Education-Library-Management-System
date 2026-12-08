const mongoose = require("mongoose");

const memberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    branch: {
      type: String,
      enum: ["B.ED 1st", "B.ED 2nd", "D.ED 1st", "D.ED 2nd"],
      required: true,
    },
    course: {
      type: String,
      enum: ["B.ED", "D.ED"],
      required: true,
    },
    membershipId: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ["Active", "Suspended", "Expired"],
      default: "Active",
    },
    joinedDate: { type: Date, default: Date.now },
    outstandingFine: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Member", memberSchema);
