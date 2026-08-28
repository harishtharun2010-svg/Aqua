import { Request, Response, NextFunction } from "express";
import crypto from "crypto";

// Extend Express Request interface to include session metadata
declare global {
  namespace Express {
    interface Request {
      sessionId?: string;
      trustedSessionId?: string;
    }
  }
}

export const SESSION_COOKIE_NAME = "sf_session";

/**
 * Session middleware:
 * - Issues an httpOnly, signed `sf_session` cookie on first visit.
 * - `req.sessionId`: Always set (for personalized reasoning profile isolation).
 * - `req.trustedSessionId`: Only set when the incoming request carried a valid signed cookie.
 * 
 * Rate limiters key off `req.trustedSessionId ?? req.ip`, preventing cookie-less scripts from
 * rotating unverified session headers to bypass rate limits while ensuring shared IPs don't collide.
 */
export function sessionMiddleware(req: Request, res: Response, next: NextFunction) {
  const signedCookie = req.signedCookies?.[SESSION_COOKIE_NAME];

  if (typeof signedCookie === "string" && signedCookie.trim().length > 0) {
    // Valid signed cookie arrived from client
    req.trustedSessionId = signedCookie.trim();
    req.sessionId = signedCookie.trim();
  } else {
    // New or unauthenticated visitor - generate fresh session ID
    const newSessionId = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex");
    req.sessionId = newSessionId;
    req.trustedSessionId = undefined;

    // Issue httpOnly, signed cookie
    res.cookie(SESSION_COOKIE_NAME, newSessionId, {
      httpOnly: true,
      signed: true,
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      secure: process.env.NODE_ENV === "production",
    });
  }

  next();
}
