const startedAt = Date.now();
const counts = new Map();
const durations = new Map();

function middleware(req, res, next) {
  if (req.path === '/metrics') return next();
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const route = req.route?.path || req.path;
    const key = `${req.method} ${route} ${Math.floor(res.statusCode / 100)}xx`;
    counts.set(key, (counts.get(key) || 0) + 1);
    durations.set(key, (durations.get(key) || 0) + Number(process.hrtime.bigint() - start) / 1e9);
  });
  next();
}

function escapeLabel(value) {
  return String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\n', '\\n');
}

function handler(req, res) {
  const lines = [
    '# HELP noteflow_http_requests_total Total HTTP requests served by route and status class.',
    '# TYPE noteflow_http_requests_total counter',
    '# HELP noteflow_http_request_duration_seconds_total Total request duration by route and status class.',
    '# TYPE noteflow_http_request_duration_seconds_total counter',
    '# HELP noteflow_process_uptime_seconds Process uptime in seconds.',
    '# TYPE noteflow_process_uptime_seconds gauge',
    `noteflow_process_uptime_seconds ${((Date.now() - startedAt) / 1000).toFixed(3)}`,
  ];
  for (const [key, count] of counts) {
    const labels = key.split(' ');
    const label = `method="${escapeLabel(labels[0])}",route="${escapeLabel(labels[1])}",status_class="${escapeLabel(labels[2])}"`;
    lines.push(`noteflow_http_requests_total{${label}} ${count}`);
    lines.push(`noteflow_http_request_duration_seconds_total{${label}} ${(durations.get(key) || 0).toFixed(6)}`);
  }
  res.type('text/plain; version=0.0.4; charset=utf-8').send(`${lines.join('\n')}\n`);
}

module.exports = { middleware, handler };
