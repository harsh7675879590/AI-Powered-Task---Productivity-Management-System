import mongoose from 'mongoose';

const subtaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['todo', 'in-progress', 'done'], default: 'todo' },
    category: { type: String, trim: true, maxlength: 40, default: 'General' },
    deadline: { type: Date, default: null },
    subtasks: { type: [subtaskSchema], default: [] },
    aiGenerated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, status: 1, deadline: 1 });

export default mongoose.model('Task', taskSchema);
