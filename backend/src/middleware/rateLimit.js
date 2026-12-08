// Process-local limiter; deploy shared rate limiting at the gateway for multi-instance deployments.
function rateLimit({limit, windowMs, maxKeys = 10000, now = Date.now}) {
  const entries = new Map();
  let sweepAt = 0;
  return (req, res, next) => {
    const time = now();
    if (time >= sweepAt) {
      for (const [key, item] of entries) if (item.until <= time) entries.delete(key);
      sweepAt = time + windowMs;
    }
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    let item = entries.get(key);
    if (!item || item.until <= time) {
      if (!item && entries.size >= maxKeys) {
        res.set("Retry-After", String(Math.ceil(windowMs / 1000)));
        return res.status(429).json({message: "Too many requests"});
      }
      item = {count: 0, until: time + windowMs};
      entries.set(key, item);
    }
    if (++item.count > limit) {
      res.set("Retry-After", String(Math.max(1, Math.ceil((item.until - time) / 1000))));
      return res.status(429).json({message: "Too many requests"});
    }
    next();
  };
}
module.exports = { rateLimit };
