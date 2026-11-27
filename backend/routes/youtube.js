const express = require('express');
const router = express.Router();

const DEFAULT_CHANNEL =
  process.env.DEFAULT_YOUTUBE_CHANNEL ||
  'https://www.youtube.com/@electriccircuitanalysis7159';

let activeChannelUrl = DEFAULT_CHANNEL;

function extractChannelIdFromHtml(html) {
  const match =
    html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/) ||
    html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/);
  return match ? match[1] : null;
}

async function resolveChannelId(channelUrl) {
  const cleanUrl = (channelUrl || DEFAULT_CHANNEL).trim();
  const directMatch = cleanUrl.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/);
  if (directMatch) return directMatch[1];

  const targetUrl = cleanUrl.startsWith('http')
    ? cleanUrl
    : `https://www.youtube.com/${cleanUrl.startsWith('@') ? cleanUrl : '@' + cleanUrl}`;

  const res = await fetch(targetUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  const html = await res.text();
  return extractChannelIdFromHtml(html);
}

async function fetchAllChannelVideos(channelUrl) {
  const channelId = await resolveChannelId(channelUrl);
  if (!channelId) {
    throw new Error('Could not resolve YouTube channel ID from that URL.');
  }

  // If YOUTUBE_API_KEY is set on Render, paginate through the full uploads playlist (all videos)
  if (process.env.YOUTUBE_API_KEY) {
    const uploadsPlaylistId = 'UU' + channelId.slice(2);
    let videos = [];
    let pageToken = '';

    do {
      const apiUrl =
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50` +
        `&playlistId=${uploadsPlaylistId}&key=${process.env.YOUTUBE_API_KEY}` +
        (pageToken ? `&pageToken=${pageToken}` : '');
      const resp = await fetch(apiUrl);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error?.message || 'YouTube API error');

      for (const item of data.items || []) {
        const vid = item.snippet?.resourceId?.videoId;
        if (!vid) continue;
        videos.push({
          id: vid,
          videoId: vid,
          title: item.snippet.title,
          module: item.snippet.channelTitle || 'Channel Lecture',
          duration: 'Lecture',
          thumbnail: item.snippet.thumbnails?.high?.url || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          publishedAt: item.snippet.publishedAt,
        });
      }
      pageToken = data.nextPageToken || '';
    } while (pageToken);

    return { channelId, channelUrl, videos };
  }

  // Fallback without API key: YouTube public RSS feed (latest 15 channel uploads)
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const xmlRes = await fetch(feedUrl);
  const xml = await xmlRes.text();

  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
  const channelTitleMatch = xml.match(/<title>([^<]+)<\/title>/);
  const channelTitle = channelTitleMatch ? channelTitleMatch[1] : 'Course Channel';

  const videos = entries.map((m) => {
    const block = m[1];
    const vid = (block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || '';
    const title = (block.match(/<title>([^<]+)<\/title>/) || [])[1] || 'Untitled Lecture';
    const publishedAt = (block.match(/<published>([^<]+)<\/published>/) || [])[1] || '';
    return {
      id: vid,
      videoId: vid,
      title,
      module: channelTitle,
      duration: 'Lecture',
      thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      publishedAt,
    };
  });

  return { channelId, channelUrl, videos };
}

router.get('/channel', async (req, res) => {
  try {
    const result = await fetchAllChannelVideos(activeChannelUrl);
    res.json({ ...result, defaultChannelUrl: DEFAULT_CHANNEL });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/channel', async (req, res) => {
  try {
    const nextUrl = (req.body?.channelUrl || '').trim() || DEFAULT_CHANNEL;
    const result = await fetchAllChannelVideos(nextUrl);
    activeChannelUrl = nextUrl;
    res.json({ ...result, defaultChannelUrl: DEFAULT_CHANNEL });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/transcript/:videoId', async (req, res) => {
  res.json({ videoId: req.params.videoId, transcript: '' });
});

module.exports = router;