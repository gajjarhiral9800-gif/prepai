import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  apiKey: { type: String, default: '' },
  streakCount: { type: Number, default: 0 },
  lastActiveDate: { type: String, default: '' },
  activeDates: { type: [String], default: [] },
  studyHistory: {
    type: [
      {
        resourceId: { type: String, required: true },
        subject: { type: String, default: 'General' },
        title: { type: String, default: '' },
        viewCount: { type: Number, default: 1 },
        lastStudiedAt: { type: Date, default: Date.now }
      }
    ],
    default: []
  },
  createdAt: { type: Date, default: Date.now }
});

export const User = mongoose.models.User || mongoose.model('User', userSchema);
