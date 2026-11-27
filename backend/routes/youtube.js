const express = require('express');
const router = express.Router();

const DEFAULT_CHANNEL_URL =
  process.env.DEFAULT_YOUTUBE_CHANNEL ||
  'https://www.youtube.com/@electriccircuitanalysis7159';

let activeChannelUrl = DEFAULT_CHANNEL_URL;

function extractChannelIdFromHtml(html) {
  const patterns = [
    /"channelId":"(UC[a-zA-Z0-9_-]{22})"/,
    /"externalId":"(UC[a-zA-Z0-9_-]{22})"/,
    /channel_id=(UC[a-zA-Z0-9_-]{22})/,
    /https:\/\/www\.youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/,
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match && match[1]) return match[1];
  }
  return null;
}

async function resolveChannelId(channelUrl) {
  const trimmed = (channelUrl || DEFAULT_CHANNEL_URL).trim();
  const directMatch = trimmed.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/);
  if (directMatch) return directMatch[1];

  const normalizedUrl = trimmed.startsWith('http')
    ? trimmed
    : `https://www.youtube.com/${trimmed.startsWith('@') ? trimmed : '@' + trimmed}`;

  const res = await fetch(normalizedUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) {
    throw new Error(`YouTube returned status ${res.status} when loading channel.`);
  }

  const html = await res.text();
  const channelId = extractChannelIdFromHtml(html);
  if (!channelId) {
    throw new Error('Could not find channel ID from that YouTube URL.');
  }
  return channelId;
}

async function fetchChannelVideos(channelUrl) {
  const channelId = await resolveChannelId(channelUrl);
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const xmlRes = await fetch(feedUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });

  if (!xmlRes.ok) {
    throw new Error('Could not load YouTube channel video feed.');
  }

  const xml = await xmlRes.text();
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
  const titleMatch = xml.match(/<title>([^<]+)<\/title>/);
  const channelName = titleMatch ? titleMatch[1] : 'YouTube Channel';

  const videos = entries
    .map((match) => {
      const block = match[1];
      const youtubeId =
        (block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || '';
      const title =
        (block.match(/<title>([^<]+)<\/title>/) || [])[1] || 'Untitled Lecture';
      const publishedAt =
        (block.match(/<published>([^<]+)<\/published>/) || [])[1] || '';
      const description =
        (block.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] ||
        title;

      if (!youtubeId) return null;
      return {
        youtubeId,
        title,
        module: channelName,
        duration: 'Lecture',
        publishedAt,
        description,
      };
    })
    .filter(Boolean);

  return { channelId, channelUrl, channelName, videos };
}

router.get('/channel', async (req, res) => {
  try {
    const result = await fetchChannelVideos(activeChannelUrl);
    res.json(result);
  } catch (err) {
    res.status(400).json({
      error: err.message || 'Unable to fetch default channel videos.',
      channelUrl: activeChannelUrl,
      videos: [],
    });
  }
});

router.put('/channel', async (req, res) => {
  try {
    const nextUrl = (req.body?.channelUrl || '').trim() || DEFAULT_CHANNEL_URL;
    const result = await fetchChannelVideos(nextUrl);
    activeChannelUrl = nextUrl;
    res.json(result);
  } catch (err) {
    res.status(400).json({
      error: err.message || 'Unable to fetch videos from that channel link.',
      videos: [],
    });
  }
});

router.get('/transcript/:videoId', async (req, res) => {
  res.json({ videoId: req.params.videoId, transcript: '' });
});

module.exports = router;