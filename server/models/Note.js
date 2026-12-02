import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  resourceId: { type: String, required: true, index: true },
  content: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now }
});

noteSchema.index({ userId: 1, resourceId: 1 }, { unique: true });

export const Note = mongoose.models.Note || mongoose.model('Note', noteSchema);
