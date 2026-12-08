/**
 * Seeds the database with a sample admin user, books, and members.
 * Run with: npm run seed
 */
require("dotenv").config();
const connectDB = require("./config/db");
const User = require("./models/User");
const Book = require("./models/Book");
const Member = require("./models/Member");

const run = async () => {
  await connectDB();

  const adminExists = await User.findOne({ email: "admin@library.com" });
  if (!adminExists) {
    await User.create({
      name: "Head Librarian",
      email: "admin@library.com",
      password: "admin123",
      role: "admin",
    });
    console.log("Created admin user -> admin@library.com / admin123");
  }

  const bookCount = await Book.countDocuments();
  if (bookCount === 0) {
    await Book.insertMany([
      {
        title: "Clean Code",
        author: "Robert C. Martin",
        isbn: "9780132350884",
        category: "Software Engineering",
        publisher: "Prentice Hall",
        publishedYear: 2008,
        rackLocation: "A1-01",
        totalCopies: 3,
        availableCopies: 3,
      },
      {
        title: "The Pragmatic Programmer",
        author: "Andrew Hunt, David Thomas",
        isbn: "9780135957059",
        category: "Software Engineering",
        publisher: "Addison-Wesley",
        publishedYear: 2019,
        rackLocation: "A1-02",
        totalCopies: 2,
        availableCopies: 2,
      },
      {
        title: "To Kill a Mockingbird",
        author: "Harper Lee",
        isbn: "9780061120084",
        category: "Fiction",
        publisher: "J. B. Lippincott & Co.",
        publishedYear: 1960,
        rackLocation: "B2-14",
        totalCopies: 4,
        availableCopies: 4,
      },
      {
        title: "Sapiens: A Brief History of Humankind",
        author: "Yuval Noah Harari",
        isbn: "9780062316097",
        category: "History",
        publisher: "Harper",
        publishedYear: 2015,
        rackLocation: "C3-05",
        totalCopies: 2,
        availableCopies: 2,
      },
    ]);
    console.log("Seeded sample books");
  }

  const memberCount = await Member.countDocuments();
  if (memberCount === 0) {
    await Member.insertMany([
      {
        name: "Asha Verma",
        email: "asha.verma@example.com",
        phone: "9876500001",
        membershipId: "LIB-00001",
        branch: "CSE",
        course: "BTech",
      },
      {
        name: "Rohan Mehta",
        email: "rohan.mehta@example.com",
        phone: "9876500002",
        membershipId: "LIB-00002",
        branch: "ME",
        course: "Diploma",
      },
    ]);
    console.log("Seeded sample members");
  }

  console.log("Seeding complete");
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
