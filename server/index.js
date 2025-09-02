const http = require('http');
const url = require('url');
const fs = require('fs').promises;
const path = require('path');
const { URLSearchParams } = require('url');
const { computeStats } = require('./stats');

const DATA_FILE = path.join(__dirname, 'progress.json');

async function readData() {
  try {
    const text = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(text);
  } catch (e) {
    return { playlists: {} };
  }
}

async function writeData(data) {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
}

// fetch playlist videos from YouTube API
async function fetchPlaylist(playlistId) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return { error: 'YOUTUBE_API_KEY not set', items: [] };
  }
  const https = require('https');
  const params = new URLSearchParams({
    part: 'snippet',
    maxResults: '50',
    playlistId,
    key: apiKey
  });
  const options = {
    hostname: 'www.googleapis.com',
    path: `/youtube/v3/playlistItems?${params.toString()}`,
    method: 'GET'
  };
  return new Promise((resolve, reject) => {
    const req = https.request(options, res => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }
  if (parsed.pathname === '/api/playlist' && req.method === 'GET') {
    const playlistId = parsed.query.playlistId;
    if (!playlistId) {
      send(res, 400, { error: 'playlistId required' });
      return;
    }
    try {
      const data = await fetchPlaylist(playlistId);
      const items = (data.items || []).map(item => ({
        videoId: item.snippet.resourceId.videoId,
        title: item.snippet.title
      }));
      send(res, 200, { items });
    } catch (e) {
      send(res, 500, { error: e.message });
    }
    return;
  }
  if (parsed.pathname === '/api/progress' && req.method === 'GET') {
    const playlistId = parsed.query.playlistId;
    const data = await readData();
    const progress = data.playlists[playlistId] || { videos: {} };
    send(res, 200, progress);
    return;
  }
  if (parsed.pathname === '/api/progress' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body);
        const { playlistId, videoId, lastTimestamp, completed, dateCompleted, scheduleDate } = payload;
        if (!playlistId || !videoId) {
          send(res, 400, { error: 'playlistId and videoId required' });
          return;
        }
        const data = await readData();
        if (!data.playlists[playlistId]) data.playlists[playlistId] = { videos: {} };
        const video = data.playlists[playlistId].videos[videoId] || {};
        if (lastTimestamp !== undefined) video.lastTimestamp = lastTimestamp;
        if (completed !== undefined) video.completed = completed;
        if (dateCompleted) video.dateCompleted = dateCompleted;
        if (scheduleDate) video.scheduleDate = scheduleDate;
        data.playlists[playlistId].videos[videoId] = video;
        await writeData(data);
        send(res, 200, { ok: true });
      } catch (e) {
        send(res, 400, { error: e.message });
      }
    });
    return;
  }
  if (parsed.pathname === '/api/stats' && req.method === 'GET') {
    const playlistId = parsed.query.playlistId;
    const data = await readData();
    const progress = data.playlists[playlistId] || { videos: {} };
    const videos = Object.values(progress.videos);
    const stats = computeStats(videos);
    send(res, 200, stats);
    return;
}
  // serve static client
  if (req.method === 'GET') {
    let filePath = path.join(__dirname, '..', 'client', parsed.pathname === '/' ? 'index.html' : parsed.pathname);
    try {
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const type = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css'
      }[ext] || 'text/plain';
      res.writeHead(200, { 'Content-Type': type });
      res.end(data);
    } catch (e) {
      res.writeHead(404);
      res.end('Not found');
    }
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('Server listening on', PORT);
});
