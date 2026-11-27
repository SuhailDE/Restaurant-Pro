import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { config } from './config/env.js';

let ioInstance = null;

function parseCookieHeader(cookieHeader = '') {
  const cookies = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[key] = val;
    }
  }
  return cookies;
}

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => callback(null, origin || true),
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers.cookie || '');
      const token = cookies.rp_token || socket.handshake.auth?.token;
      if (token) {
        const decoded = jwt.verify(token, config.jwtSecret);
        socket.data.userId = String(decoded.id);
        socket.data.role = decoded.role;
        socket.join(`user:${decoded.id}`);
        if (decoded.role === 'kitchen' || decoded.role === 'admin') {
          socket.join('kitchen');
        }
        if (decoded.role === 'admin') {
          socket.join('admin');
        }
      }
    } catch {
      // Unauthenticated socket remains outside privileged rooms
    }

    socket.on('join:role', () => {
      if (socket.data?.role === 'kitchen' || socket.data?.role === 'admin') {
        socket.join('kitchen');
      }
      if (socket.data?.role === 'admin') {
        socket.join('admin');
      }
    });
  });

  return ioInstance;
}

export function emitOrderCreated(order) {
  if (!ioInstance || !order) return;
  ioInstance.to('kitchen').to('admin').emit('order:created', order);
  const uid = typeof order.user === 'object' ? order.user?._id : order.user;
  if (uid) {
    ioInstance.to(`user:${uid}`).emit('order:created', order);
  }
}

export function emitOrderStatusUpdated(order) {
  if (!ioInstance || !order) return;
  ioInstance.to('kitchen').to('admin').emit('order:statusUpdated', order);
  const uid = typeof order.user === 'object' ? order.user?._id : order.user;
  if (uid) {
    ioInstance.to(`user:${uid}`).emit('order:statusUpdated', order);
  }
}

export function emitReservationUpdated(reservation) {
  if (!ioInstance || !reservation) return;
  ioInstance.to('admin').emit('reservation:updated', reservation);
  const uid = typeof reservation.user === 'object' ? reservation.user?._id : reservation.user;
  if (uid) {
    ioInstance.to(`user:${uid}`).emit('reservation:updated', reservation);
  }
}
