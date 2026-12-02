import { isAdminEmail } from '../utils/adminConfig.js';

export const adminMiddleware = (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');

  if (!req.user || req.user.role !== 'admin' || !isAdminEmail(req.user.email)) {
    return res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
  }
  next();
};
