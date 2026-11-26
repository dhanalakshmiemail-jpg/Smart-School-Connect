import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { COOKIE_NAME, clearSessionCookie, readSession, setSessionCookie } from '../middleware/authMiddleware';
import { buildProfile, verifyPassword, verifyStudentPin } from '../services/authService';
import { ApiError } from '../utils/ApiError';
import { asyncHandler, sendOk } from '../utils/http';

export const login = asyncHandler(async (req, res) => {
  const user = await verifyPassword(req.body.email, req.body.password);
  setSessionCookie(res, user);
  sendOk(res, { user: await buildProfile(user) });
});

export const studentLogin = asyncHandler(async (req, res) => {
  const user = await verifyStudentPin(req.body.studentCode, req.body.pin);
  setSessionCookie(res, user);
  sendOk(res, { user: await buildProfile(user) });
});

// Clears the cookie and bumps tokenVersion so any copy of the old cookie stops working.
export const logout = asyncHandler(async (req, res) => {
  const session = readSession(req.cookies?.[COOKIE_NAME]);
  if (session) await User.updateOne({ _id: session.sub, tokenVersion: session.tv }, { $inc: { tokenVersion: 1 } });
  clearSessionCookie(res);
  sendOk(res, { loggedOut: true });
});

export const me = asyncHandler(async (req, res) => sendOk(res, { user: await buildProfile(req.user!) }));

export const updateProfile = asyncHandler(async (req, res) => {
  req.user!.name = req.body.name;
  await req.user!.save();
  sendOk(res, { user: await buildProfile(req.user!) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user!._id).select('+passwordHash');
  if (!user || !(await bcrypt.compare(req.body.currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'Your current password is not correct.', 'WRONG_PASSWORD', { currentPassword: ['Incorrect password.'] });
  }
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  user.tokenVersion += 1; // signs out every other session
  await user.save();
  setSessionCookie(res, user); // keep this browser signed in
  sendOk(res, { changed: true });
});
