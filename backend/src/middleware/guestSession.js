const { newSessionId } = require('../services/authService');


// Ensures every visitor has a session cookie. For logged-in users the cart
// is keyed on their user ID instead, so this cookie mainly serves guests.
const guestSession = (req, res, next) => {
  let sessionId = req.cookies ? req.cookies.session_id : null;

  if (!sessionId) {
    sessionId = newSessionId();
    res.cookie('session_id', sessionId, {
      httpOnly: true, // JS on the page cannot read it — protects against XSS theft
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, matches cart TTL
    });
  }

  req.sessionId = sessionId;
  next();
};

module.exports = guestSession;
