const express = require("express");
const router = express.Router();
const User = require("../models/Users");
const Expense = require("../models/Expense");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");

//Route1:create a user using :POST "/api/auth/createUser" no login required
router.post("/createUser", async (req, res) => {
  // Password hashing
  console.log("request data is :" + req.body);
  const salt = await bcrypt.genSalt(10);
  const secPass = await bcrypt.hash(req.body.password, salt);

  // User Creation
  user = await new User({
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone,
    password: secPass,
  });
  user.save().then(() => {
    res.json({ msg: "User Created Successfully" });
  });
});

//Route2: Authenticate a user using :POST "/api/auth/login", no login required
router.post("/loginUser", async (req, res) => {
  const { email, password } = req.body;

  try {
    // Check if user exists
    let user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    // Compare password
    const passwordCompare = await bcrypt.compare(password, user.password);
    if (!passwordCompare) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    // Success
    res.json({
      msg: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).send({ msg: "Internal server error" });
  }
});

router.post("/addExpense", async (req, res) => {
  try {
    console.log("Incoming Expense:", req.body);
    const expense = new Expense(req.body);
    await expense.save();
    res.json({ msg: "Expense added successfully", expense });
  } catch (error) {
    console.error("Error adding expense:", error.message);
    res.status(500).json({ msg: "Error adding expense", error: error.message });
  }
});

// Get expenses for a user
router.get("/getExpenses/:userId", async (req, res) => {
  try {
    console.log("Fetching expenses for userId:", req.params.userId);

    const expenses = await Expense.find({ userId: req.params.userId })
    .sort({ _id: -1 }); // descending order by date

    res.json(expenses);
  } catch (error) {
    res.status(500).json({ msg: "Error fetching expenses", error: error.message });
  }
});


router.put("/updateExpense/:id", async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!expense) return res.status(404).json({ msg: "Expense not found" });
    res.json({ msg: "Expense updated successfully", expense });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Error updating expense", error: error.message });
  }
});


router.delete("/deleteExpense/:id", async (req, res) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) {
      return res.status(404).json({ msg: "Expense not found" });
    }
    res.json({ msg: "Expense deleted successfully" });
  } catch (error) {
    console.error("Error deleting expense:", error);
    res.status(500).json({ msg: "Error deleting expense", error: error.message });
  }
});

// Get expense summary (category-wise + monthly-wise)
const mongoose = require("mongoose"); // make sure mongoose is imported at the top

router.get("/getExpenseSummary/:userId", async (req, res) => {
  try {
    // Convert userId from params to ObjectId
    const userId = new mongoose.Types.ObjectId(req.params.userId);
    console.log("user id:", userId);

    // 1. Category-wise summary
    const categorySummary = await Expense.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
          average: { $avg: "$amount" }
        }
      },
      {
        $project: {
          _id: 0,
          category: "$_id",
          total: 1,
          average: 1
        }
      }
    ]);

    // 2. Monthly-wise summary
    const monthlySummary = await Expense.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { year: { $year: "$date" }, month: { $month: "$date" } },
          total: { $sum: "$amount" },
          average: { $avg: "$amount" }
        }
      },
      {
        $project: {
          _id: 0,
          month: "$_id.month",
          year: "$_id.year",
          total: 1,
          average: 1
        }
      },
      { $sort: { year: 1, month: 1 } }
    ]);

    // Convert month number to month name
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    const monthlySummaryWithNames = monthlySummary.map(item => ({
      month: `${monthNames[item.month - 1]}-${item.year}`,
      total: item.total,
      average: item.average
    }));

    res.json({ categorySummary, monthlySummary: monthlySummaryWithNames });

  } catch (error) {
    console.error("Error fetching expense summary:", error);
    res.status(500).json({ msg: "Error fetching expense summary", error: error.message });
  }
});



module.exports = router;
