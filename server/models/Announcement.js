import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  type: { type: String, enum: ['info', 'important', 'event'], default: 'info' },
  createdBy: { type: String, default: 'Admin' },
  createdAt: { type: Date, default: Date.now }
});

export const Announcement =
  mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);
