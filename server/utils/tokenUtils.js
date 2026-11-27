import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export function signToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      role: user.role,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpire,
    }
  );
}

export function getCookieOptions(req) {
  const isHttps =
    req?.secure ||
    req?.headers?.['x-forwarded-proto'] === 'https' ||
    config.appUrl.startsWith('https://');

  if (isHttps) {
    return {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    };
  }

  return {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export function sendTokenCookie(res, req, user, statusCode = 200) {
  const token = signToken(user);
  res.cookie('rp_token', token, getCookieOptions(req));

  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    address: user.address || '',
    role: user.role,
    profileImage: user.profileImage || '',
    isActive: user.isActive !== false,
    createdAt: user.createdAt,
  };

  return res.status(statusCode).json({
    success: true,
    user: safeUser,
  });
}
