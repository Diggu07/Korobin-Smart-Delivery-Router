// Wraps a function call and records execution time in milliseconds
function measureTime(fn, ...args) {
  const start = process.hrtime();
  const result = fn(...args);
  const end = process.hrtime(start);
  
  // Convert to milliseconds
  const duration_ms = (end[0] * 1000) + (end[1] / 1000000);
  return { result, duration_ms };
}

module.exports = { measureTime };
