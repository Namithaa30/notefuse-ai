import mongoose from 'mongoose';

const noteSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, default: 'Untitled Study Session' },
    masterNote: { type: String, required: true },
    hardConflicts: [
      {
        topic: String,
        description: String,
        sourceA: String,
        sourceB: String,
      },
    ],
    uniqueContributions: [
      {
        source: String,
        contribution: String,
      },
    ],
    flashcards: [
      {
        front: String,
        back: String,
      },
    ],
    quizQuestions: [
      {
        question: String,
        options: [String],
        answer: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('NoteSession', noteSessionSchema);
