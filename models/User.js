const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String,
    resumeScores: [Number],
    interviewScores: [Number],
    streak: { type: Number, default: 0 }
});

module.exports = mongoose.model("User", userSchema);