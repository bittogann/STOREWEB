const jwt = require('jsonwebtoken')

// Yêu cầu đăng nhập: gắn req.user = { id }
module.exports = function authMiddleware(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Bạn cần đăng nhập.' })
  }
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET)
    req.user = { id: decoded.id }
    next()
  } catch {
    return res.status(401).json({ success: false, message: 'Phiên đăng nhập đã hết hạn.' })
  }
}
