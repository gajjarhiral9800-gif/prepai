import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { User } from './models/User.js';
import { Session } from './models/Session.js';
import { Resource } from './models/Resource.js';
import { Announcement } from './models/Announcement.js';
import { Note } from './models/Note.js';
import { computeUpdatedStreak, getActiveStreak, toDateKey } from './utils/streak.js';
import { ADMIN_EMAIL } from './utils/adminConfig.js';
import { computeCareerFit } from './utils/careerFit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

let isMongoConnected = false;
let gridFsBucket = null;

// Auto-seed Root Admin Account if missing
async function seedAdminUser() {
  try {
    const adminEmail = ADMIN_EMAIL;
    const defaultAdminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
    const existingAdmin = isMongoConnected 
      ? await User.findOne({ email: adminEmail })
      : readJsonDb().users.find(u => u.email.toLowerCase() === adminEmail);

    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(defaultAdminPassword, salt);

      if (isMongoConnected) {
        await User.create({
          name: 'Hiral Gajjar',
          email: adminEmail,
          passwordHash,
          role: 'admin'
        });
      } else {
        const data = readJsonDb();
        data.users.push({
          id: 'admin_root',
          name: 'Hiral Gajjar',
          email: adminEmail,
          passwordHash,
          role: 'admin',
          apiKey: '',
          createdAt: new Date().toISOString()
        });
        writeJsonDb(data);
      }
      console.log(`👑 Root admin user auto-seeded for ${adminEmail}`);
    }
  } catch (err) {
    console.error('Failed to seed admin user:', err);
  }
}

// Attempt MongoDB Connection
// Attempt MongoDB Connection
const mongoUri = process.env.MONGODB_URI;

export const dbReady = (async () => {
  if (!mongoUri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI is missing in production');
    }

    console.warn('MONGODB_URI missing; using local JSON fallback.');
    await seedAdminUser();
    return;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 15000
    });

    isMongoConnected = true;
    gridFsBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'studyResources'
    });
    console.log('MongoDB Atlas connected successfully');

    await seedAdminUser();
  } catch (err) {
    isMongoConnected = false;
    console.error('MongoDB connection failed:', err.message);

    if (process.env.NODE_ENV === 'production') {
      throw err;
    }

    await seedAdminUser();
  }
})();

// --- JSON File Fallback Engine ---
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const initialData = { users: [], sessions: [], resources: [], announcements: [], notes: [] };

function readJsonDb() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
      return initialData;
    }
    const content = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(content || '{}');
    return {
      users: parsed.users || [],
      sessions: parsed.sessions || [],
      resources: parsed.resources || [],
      announcements: parsed.announcements || [],
      notes: parsed.notes || []
    };
  } catch (err) {
    return initialData;
  }
}

function writeJsonDb(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error writing JSON database:', err);
  }
}

// Unified Database Abstraction Layer
export const db = {
  findUserByEmail: async (email) => {
    if (isMongoConnected) {
      try {
        const user = await User.findOne({ email: email.toLowerCase() }).lean();
        if (user) {
          user.id = user._id.toString();
          return user;
        }
      } catch (e) {}
    }
    const data = readJsonDb();
    return data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  findUserById: async (id) => {
    if (isMongoConnected) {
      try {
        const user = await User.findById(id).lean();
        if (user) {
          user.id = user._id.toString();
          return user;
        }
      } catch (e) {}
    }
    const data = readJsonDb();
    return data.users.find(u => u.id === id);
  },

  createUser: async (userObj) => {
    if (isMongoConnected) {
      try {
        const newUser = await User.create({
          name: userObj.name,
          email: userObj.email.toLowerCase(),
          passwordHash: userObj.passwordHash,
          role: userObj.role || 'student',
          apiKey: userObj.apiKey || '',
          streakCount: 0,
          lastActiveDate: '',
          activeDates: []
        });
        const obj = newUser.toObject();
        obj.id = obj._id.toString();
        return obj;
      } catch (e) { console.error('Mongo create error:', e); }
    }
    const data = readJsonDb();
    const newUser = {
      id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      createdAt: new Date().toISOString(),
      role: userObj.role || 'student',
      apiKey: '',
      streakCount: 0,
      lastActiveDate: '',
      activeDates: [],
      ...userObj
    };
    data.users.push(newUser);
    writeJsonDb(data);
    return newUser;
  },

  updateUserPassword: async (email, passwordHash) => {
    const cleanEmail = email.trim().toLowerCase();
    if (isMongoConnected) {
      try {
        const updated = await User.findOneAndUpdate(
          { email: cleanEmail },
          { passwordHash },
          { new: true }
        ).lean();
        if (updated) {
          return { ...updated, id: updated._id.toString() };
        }
      } catch (e) {
        console.error('Mongo updateUserPassword error:', e);
      }
    }
    const data = readJsonDb();
    const userIndex = (data.users || []).findIndex(u => u.email.toLowerCase() === cleanEmail);
    if (userIndex !== -1) {
      data.users[userIndex].passwordHash = passwordHash;
      writeJsonDb(data);
      return data.users[userIndex];
    }
    return null;
  },

  recordUserActivity: async (userId, todayKey = toDateKey()) => {
    if (!userId) return null;

    if (isMongoConnected) {
      try {
        const user = await User.findById(userId).lean();
        if (user) {
          const next = computeUpdatedStreak(user, todayKey);
          if (next.changed) {
            const updated = await User.findByIdAndUpdate(
              userId,
              {
                streakCount: next.streakCount,
                lastActiveDate: next.lastActiveDate,
                activeDates: next.activeDates
              },
              { new: true }
            ).lean();
            if (updated) {
              updated.id = updated._id.toString();
              return updated;
            }
          }
          user.id = user._id.toString();
          return user;
        }
      } catch (e) {
        console.error('Mongo recordUserActivity error:', e);
      }
    }

    const data = readJsonDb();
    const idx = (data.users || []).findIndex(u => u.id === userId);
    if (idx !== -1) {
      const next = computeUpdatedStreak(data.users[idx], todayKey);
      if (next.changed) {
        data.users[idx].streakCount = next.streakCount;
        data.users[idx].lastActiveDate = next.lastActiveDate;
        data.users[idx].activeDates = next.activeDates;
        writeJsonDb(data);
      }
      return data.users[idx];
    }
    return null;
  },

  saveSession: async (sessionObj) => {
    if (isMongoConnected) {
      try {
        const newSess = await Session.create({
          userId: sessionObj.userId,
          type: sessionObj.type,
          title: sessionObj.title,
          score: sessionObj.score || 0,
          data: sessionObj.data || {}
        });
        const obj = newSess.toObject();
        obj.id = obj._id.toString();
        return obj;
      } catch (e) {}
    }
    const data = readJsonDb();
    const newSession = {
      id: 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      timestamp: new Date().toISOString(),
      ...sessionObj
    };
    data.sessions.push(newSession);
    writeJsonDb(data);
    return newSession;
  },

  getUserSessions: async (userId) => {
    if (isMongoConnected) {
      try {
        const sessions = await Session.find({ userId }).sort({ timestamp: 1 }).lean();
        return sessions.map(s => ({ ...s, id: s._id.toString() }));
      } catch (e) {}
    }
    const data = readJsonDb();
    return (data.sessions || []).filter(s => s.userId === userId);
  },

  getAllSessions: async () => {
    if (isMongoConnected) {
      try {
        const sessions = await Session.find().sort({ timestamp: -1 }).lean();
        return sessions.map(s => ({ ...s, id: s._id.toString() }));
      } catch (e) {}
    }
    const data = readJsonDb();
    return data.sessions || [];
  },

  getAllUsers: async () => {
    if (isMongoConnected) {
      try {
        const users = await User.find().lean();
        return users.map(u => ({ ...u, id: u._id.toString() }));
      } catch (e) {}
    }
    const data = readJsonDb();
    return data.users || [];
  },

  // --- ADMIN PANEL DATABASE METHODS ---
  getAdminAnalytics: async () => {
    let totalStudents = 0;
    let totalInterviews = 0;
    let totalQuizzes = 0;
    let totalResumes = 0;
    let totalScores = [];

    if (isMongoConnected) {
      try {
        totalStudents = await User.countDocuments({ role: 'student' });
        const allSessions = await Session.find().lean();
        totalInterviews = allSessions.filter(s => s.type === 'interview').length;
        totalQuizzes = allSessions.filter(s => s.type === 'quiz').length;
        totalResumes = allSessions.filter(s => s.type === 'resume').length;
        totalScores = allSessions.map(s => s.score).filter(s => typeof s === 'number' && s > 0);
      } catch (e) {}
    } else {
      const data = readJsonDb();
      totalStudents = data.users.filter(u => u.role !== 'admin').length;
      totalInterviews = data.sessions.filter(s => s.type === 'interview').length;
      totalQuizzes = data.sessions.filter(s => s.type === 'quiz').length;
      totalResumes = data.sessions.filter(s => s.type === 'resume').length;
      totalScores = data.sessions.map(s => s.score).filter(s => typeof s === 'number' && s > 0);
    }

    const avgPlatformScore = totalScores.length > 0 
      ? Math.round(totalScores.reduce((a, b) => a + b, 0) / totalScores.length)
      : 82;

    return {
      totalStudents,
      totalInterviews,
      totalQuizzes,
      totalResumes,
      avgPlatformScore
    };
  },

  getAllUsersWithMetrics: async () => {
    let users = [];
    let sessions = [];
    let resources = [];
    let notes = [];

    if (isMongoConnected) {
      try {
        [users, sessions, resources, notes] = await Promise.all([
          User.find().lean(),
          Session.find().lean(),
          Resource.find().lean(),
          Note.find().select('userId resourceId').lean()
        ]);
      } catch (e) {}
    } else {
      const data = readJsonDb();
      users = data.users || [];
      sessions = data.sessions || [];
      resources = data.resources || [];
      notes = data.notes || [];
    }

    return users.map(u => {
      const uId = u._id ? u._id.toString() : u.id;
      const uSessions = sessions.filter(s => s.userId === uId);
      const uNoteResourceIds = notes
        .filter(n => n.userId === uId)
        .map(n => n.resourceId);
      const scores = uSessions.map(s => s.score).filter(s => typeof s === 'number');
      const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

      const careerFit = computeCareerFit({
        sessions: uSessions,
        studyHistory: u.studyHistory || [],
        noteResourceIds: uNoteResourceIds,
        resources
      });

      return {
        id: uId,
        name: u.name,
        email: u.email,
        role: u.role || 'student',
        createdAt: u.createdAt,
        sessionsCount: uSessions.length,
        avgScore,
        streak: getActiveStreak(u, uSessions),
        topFieldId: careerFit?.primary?.id || '',
        topField: careerFit?.primary?.label || '',
        topFieldTag: careerFit?.primary?.tagClass || 'general',
        topFieldFit: careerFit?.primary?.fitPercentage || 0,
        topFieldRoles: careerFit?.primary?.roles || []
      };
    });
  },

  deleteUser: async (id) => {
    if (isMongoConnected) {
      try {
        await User.findByIdAndDelete(id);
        await Session.deleteMany({ userId: id });
        return true;
      } catch (e) {}
    }
    const data = readJsonDb();
    data.users = data.users.filter(u => u.id !== id);
    data.sessions = data.sessions.filter(s => s.userId !== id);
    writeJsonDb(data);
    return true;
  },

  // System telemetry
  isMongoConnected: () => isMongoConnected,

  // GridFS file storage for Study Hub PDFs
  saveResourceFile: async ({ buffer, filename, contentType }) => {
    if (!isMongoConnected || !gridFsBucket) return null;
    return new Promise((resolve, reject) => {
      const uploadStream = gridFsBucket.openUploadStream(filename, {
        contentType: contentType || 'application/pdf'
      });
      uploadStream.on('finish', () => resolve(uploadStream.id.toString()));
      uploadStream.on('error', reject);
      uploadStream.end(buffer);
    });
  },
  openResourceStream: (gridFsId) => {
    if (!isMongoConnected || !gridFsBucket || !gridFsId) return null;
    try {
      const objectId = new mongoose.Types.ObjectId(gridFsId);
      return gridFsBucket.openDownloadStream(objectId);
    } catch (e) {
      return null;
    }
  },
  deleteResourceFile: async (gridFsId) => {
    if (!isMongoConnected || !gridFsBucket || !gridFsId) return false;
    try {
      const objectId = new mongoose.Types.ObjectId(gridFsId);
      await gridFsBucket.delete(objectId);
      return true;
    } catch (e) {
      return false;
    }
  },

  // Resources
  getResources: async () => {
    if (isMongoConnected) {
      try {
        const resList = await Resource.find().sort({ uploadedAt: -1 }).lean();
        return resList.map(r => ({ ...r, id: r._id.toString() }));
      } catch (e) {}
    }
    return [...(readJsonDb().resources || [])].reverse();
  },
  getResourceById: async (id) => {
    if (isMongoConnected) {
      try {
        const r = await Resource.findById(id).lean();
        if (r) return { ...r, id: r._id.toString() };
      } catch (e) {}
    }
    const data = readJsonDb();
    return (data.resources || []).find(r => r.id === id || r._id === id);
  },
  createResource: async (obj) => {
    if (isMongoConnected) {
      try {
        const resObj = await Resource.create(obj);
        const created = { ...resObj.toObject(), id: resObj._id.toString() };
        if (created.gridFsId) {
          const streamUrl = `/api/resources/${created.id}/download?inline=1`;
          await Resource.findByIdAndUpdate(created.id, { fileUrl: streamUrl });
          created.fileUrl = streamUrl;
        }
        return created;
      } catch (e) { console.error('Mongo createResource error:', e); }
    }
    const data = readJsonDb();
    const newRes = { id: 'res_' + Date.now(), uploadedAt: new Date().toISOString(), ...obj };
    data.resources.push(newRes);
    writeJsonDb(data);
    return newRes;
  },
  deleteResource: async (id) => {
    if (isMongoConnected) {
      try { await Resource.findByIdAndDelete(id); return true; } catch (e) {}
    }
    const data = readJsonDb();
    data.resources = data.resources.filter(r => r.id !== id && r._id !== id);
    writeJsonDb(data);
    return true;
  },

  // Announcements
  getAnnouncements: async () => {
    if (isMongoConnected) {
      try {
        const list = await Announcement.find().sort({ createdAt: -1 }).lean();
        return list.map(a => ({ ...a, id: a._id.toString() }));
      } catch (e) {}
    }
    return [...(readJsonDb().announcements || [])].reverse();
  },
  createAnnouncement: async (obj) => {
    if (isMongoConnected) {
      try {
        const created = await Announcement.create(obj);
        return { ...created.toObject(), id: created._id.toString() };
      } catch (e) {}
    }
    const data = readJsonDb();
    const newAnn = { id: 'ann_' + Date.now(), createdAt: new Date().toISOString(), ...obj };
    data.announcements.push(newAnn);
    writeJsonDb(data);
    return newAnn;
  },
  deleteAnnouncement: async (id) => {
    if (isMongoConnected) {
      try { await Announcement.findByIdAndDelete(id); return true; } catch (e) {}
    }
    const data = readJsonDb();
    data.announcements = (data.announcements || []).filter(a => a.id !== id && a._id !== id);
    writeJsonDb(data);
    return true;
  },

  // Student Study Hub Notes & Activity
  getUserNoteResourceIds: async (userId) => {
    if (!userId) return [];
    if (isMongoConnected) {
      try {
        const list = await Note.find({ userId }).select('resourceId').lean();
        return list.map(n => n.resourceId).filter(Boolean);
      } catch (e) {}
    }
    const data = readJsonDb();
    return (data.notes || [])
      .filter(n => n.userId === userId)
      .map(n => n.resourceId)
      .filter(Boolean);
  },
  recordResourceStudy: async (userId, resource) => {
    if (!userId || !resource) return null;
    const resourceId = resource.id || (resource._id ? resource._id.toString() : '');
    if (!resourceId) return null;

    const subject = resource.subject || 'General';
    const title = resource.title || '';
    const now = new Date();

    if (isMongoConnected) {
      try {
        const user = await User.findById(userId);
        if (user) {
          const history = Array.isArray(user.studyHistory) ? user.studyHistory : [];
          const existing = history.find(h => h.resourceId === resourceId);
          if (existing) {
            existing.subject = subject;
            existing.title = title;
            existing.viewCount = (existing.viewCount || 1) + 1;
            existing.lastStudiedAt = now;
          } else {
            history.push({
              resourceId,
              subject,
              title,
              viewCount: 1,
              lastStudiedAt: now
            });
          }
          user.studyHistory = history;
          await user.save();
          return user.studyHistory;
        }
      } catch (e) {
        console.error('Mongo recordResourceStudy error:', e);
      }
    }

    const data = readJsonDb();
    const idx = (data.users || []).findIndex(u => u.id === userId);
    if (idx !== -1) {
      if (!Array.isArray(data.users[idx].studyHistory)) {
        data.users[idx].studyHistory = [];
      }
      const existing = data.users[idx].studyHistory.find(h => h.resourceId === resourceId);
      if (existing) {
        existing.subject = subject;
        existing.title = title;
        existing.viewCount = (existing.viewCount || 1) + 1;
        existing.lastStudiedAt = now.toISOString();
      } else {
        data.users[idx].studyHistory.push({
          resourceId,
          subject,
          title,
          viewCount: 1,
          lastStudiedAt: now.toISOString()
        });
      }
      writeJsonDb(data);
      return data.users[idx].studyHistory;
    }
    return null;
  },
  getUserNote: async (userId, resourceId) => {
    if (!userId || !resourceId) return '';
    if (isMongoConnected) {
      try {
        const note = await Note.findOne({ userId, resourceId }).lean();
        return note ? note.content || '' : '';
      } catch (e) {}
    }
    const data = readJsonDb();
    const found = (data.notes || []).find(
      n => n.userId === userId && n.resourceId === resourceId
    );
    return found ? found.content || '' : '';
  },
  saveUserNote: async (userId, resourceId, content) => {
    if (!userId || !resourceId) return '';
    const cleanContent = typeof content === 'string' ? content : '';
    if (isMongoConnected) {
      try {
        const saved = await Note.findOneAndUpdate(
          { userId, resourceId },
          { content: cleanContent, updatedAt: new Date() },
          { upsert: true, new: true }
        ).lean();
        return saved ? saved.content : cleanContent;
      } catch (e) {}
    }
    const data = readJsonDb();
    if (!Array.isArray(data.notes)) data.notes = [];
    const idx = data.notes.findIndex(n => n.userId === userId && n.resourceId === resourceId);
    if (idx !== -1) {
      data.notes[idx].content = cleanContent;
      data.notes[idx].updatedAt = new Date().toISOString();
    } else {
      data.notes.push({
        id: 'note_' + Date.now(),
        userId,
        resourceId,
        content: cleanContent,
        updatedAt: new Date().toISOString()
      });
    }
    writeJsonDb(data);
    return cleanContent;
  }
};
