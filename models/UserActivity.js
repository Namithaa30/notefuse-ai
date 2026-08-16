import mongoose from 'mongoose';

// One document per user per calendar day.
// Used to compute consecutive-day streaks.
const userActivitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // 'YYYY-MM-DD'
    quizCompleted: { type: Boolean, default: false },
    flashcardsReviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userActivitySchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.model('UserActivity', userActivitySchema);
