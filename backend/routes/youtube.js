const express = require('express');
const db = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

const router = express.Router();

const CURATED_CHANNEL_VIDEOS = [
  {
    youtubeId: '6TO2-RE8KVM',
    title: 'Electric Circuit Analysis Problem in RLC Transient',
    publishedAt: '2025-03-07',
    duration: '05:28',
    module: 'RLC Transients',
    transcriptFallback:
      'Solve for i(t) in a series RLC circuit when the switch closes at t=0 with zero initial inductor current i(0)=0 and zero initial capacitor voltage vc(0)=0. R = 5 ohms, L = 1 H, C = 0.25 F, applied voltage V(t) = 6e^(-2t). Step 1: Write KVL in time domain: 5i + 1*(di/dt) + (1/0.25)∫i dt = 6e^(-2t). Step 2: Apply Laplace transform: (5 + s + 4/s)I(s) = 6/(s+2), giving I(s) = 6s / ((s+1)(s+4)(s+2)). Step 3: Partial fraction expansion I(s) = A/(s+1) + B/(s+2) + C/(s+4) yields A = -2, B = 6, C = -4. Step 4: Inverse Laplace transform gives i(t) = -2e^(-t) + 6e^(-2t) - 4e^(-4t).'
  },
  {
    youtubeId: 'dgbv4CqhoJU',
    title: 'Electric Circuit Analysis - Transients (RC Circuit)',
    publishedAt: '2025-03-07',
    duration: '11:39',
    module: 'RC Transients',
    transcriptFallback:
      'DC transient analysis of series RC circuits. Capacitor voltage cannot change instantaneously: vc(0+) = vc(0-). Uncharged capacitor acts as short circuit at t=0+ and open circuit at steady state t -> infinity. Time constant tau = R_eq * C. Complete response vc(t) = vc(infinity) + [vc(0+) - vc(infinity)] * e^(-t/tau).'
  },
  {
    youtubeId: 'cfERoM5V3co',
    title: 'Electronics Circuit Analysis - Transients (RL Circuit)',
    publishedAt: '2020-06-22',
    duration: '24:30',
    module: 'RL Transients',
    transcriptFallback:
      'Transient behavior of first-order RL circuits. Inductor current cannot change instantaneously: iL(0+) = iL(0-). At t=0+, an unenergized inductor acts as an open circuit; at DC steady state t -> infinity, an ideal inductor acts as a short circuit. Time constant tau = L / R_eq.'
  },
  {
    youtubeId: 'LlF_fs2anxY',
    title: 'Electric Circuit Analysis (RL Transients Problems)',
    publishedAt: '2020-07-20',
    duration: '15:15',
    module: 'RL Transients',
    transcriptFallback:
      'Worked numerical problems on RL switching transients: finding initial conditions before switching (t=0-), equivalent Thevenin resistance seen by the inductor after switching, time constant tau = L/R, and inductor voltage vL(t) = L * diL/dt.'
  },
  {
    youtubeId: 'cXroGa_jzjk',
    title: 'Electric Circuit Analysis (RLC Transient Problem)',
    publishedAt: '2020-07-21',
    duration: '08:07',
    module: 'RLC Transients',
    transcriptFallback:
      'Second-order RLC transient circuit solution using differential equations and Laplace transform method, identifying overdamped, critically damped, and underdamped pole locations in the s-plane.'
  },
  {
    youtubeId: 'JG3Fx3pEP20',
    title: 'Electric Circuit Analysis (Transients in RLC Circuit)',
    publishedAt: '2021-11-03',
    duration: '09:59',
    module: 'RLC Transients',
    transcriptFallback:
      'Complete transient analysis in RLC networks with non-zero initial conditions: modeling initial inductor current as an impulse/current source and initial capacitor voltage V0/s in the s-domain.'
  },
  {
    youtubeId: '8Jaj7pJI8-Y',
    title: 'Electric Circuit Analysis - Resonance in AC Circuit (Series Resonance : Part - I)',
    publishedAt: '2020-06-17',
    duration: '13:53',
    module: 'AC Resonance',
    transcriptFallback:
      'Series RLC AC resonance occurs when inductive reactance equals capacitive reactance (XL = XC). Resonant frequency fr = 1 / (2*pi*sqrt(L*C)). At resonance, impedance Z = R (minimum), current I = V/R (maximum), power factor is unity (1), Quality factor Q = omega_r * L / R, and bandwidth BW = R / L.'
  },
  {
    youtubeId: 'YOl-V9bMNaI',
    title: 'Electric Circuit Analysis - Resonance in a.c circuit (Parallel Resonance)',
    publishedAt: '2020-06-19',
    duration: '15:08',
    module: 'AC Resonance',
    transcriptFallback:
      'Parallel resonance (anti-resonance) in tank circuits: net susceptance B = 0, dynamic impedance Zr = L / (C*R), line current is minimum at resonance, and current magnification occurs in the inductive and capacitive branches.'
  },
  {
    youtubeId: 'CQvVO5X6u6E',
    title: 'Electric Circuit Analysis - Two Port network (Z & Y Parameters)',
    publishedAt: '2021-11-03',
    duration: '11:25',
    module: 'Two-Port Networks',
    transcriptFallback:
      'Two-port network characterization via Z-parameters (open-circuit impedance: V1 = Z11*I1 + Z12*I2, V2 = Z21*I1 + Z22*I2) and Y-parameters (short-circuit admittance: I1 = Y11*V1 + Y12*V2, I2 = Y21*V1 + Y22*V2). Reciprocity requires Z12 = Z21 (or Y12 = Y21); symmetry requires Z11 = Z22. [Y] = [Z]^(-1).'
  }
];

function getConfiguredChannelUrl() {
  const row = db.prepare("SELECT value FROM app_settings WHERE key = 'youtube_channel_url'").get();
  return row?.value || process.env.DEFAULT_YOUTUBE_CHANNEL || 'https://www.youtube.com/@electriccircuitanalysis7159';
}

function inferModule(title) {
  const t = title.toLowerCase();
  if (t.includes('rlc')) return 'RLC Transients';
  if (t.includes('rc')) return 'RC Transients';
  if (t.includes('rl')) return 'RL Transients';
  if (t.includes('resonance')) return 'AC Resonance';
  if (t.includes('two port') || t.includes('two-port')) return 'Two-Port Networks';
  return 'Circuit Analysis';
}

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n/g, ' ');
}

async function resolveChannelId(channelUrl) {
  const directMatch = channelUrl.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);
  if (directMatch) return directMatch[1];

  const res = await fetch(channelUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9'
    }
  });
  const html = await res.text();
  const idMatch =
    html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/) ||
    html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/) ||
    html.match(/<meta itemprop="identifier" content="(UC[a-zA-Z0-9_-]{22})"/);
  return idMatch ? idMatch[1] : null;
}

async function fetchChannelRssVideos(channelId) {
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const res = await fetch(feedUrl);
  if (!res.ok) return [];
  const xml = await res.text();

  const channelTitleMatch = xml.match(/<author>\s*<name>([^<]+)<\/name>/);
  const channelName = channelTitleMatch ? decodeXmlEntities(channelTitleMatch[1]) : 'ACEW Edu Videos';

  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
  return entries.map((match) => {
    const entry = match[1];
    const vid = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || '';
    const title = decodeXmlEntities((entry.match(/<title>([^<]+)<\/title>/) || [])[1] || 'Untitled Lecture');
    const published = ((entry.match(/<published>([^<]+)<\/published>/) || [])[1] || '').slice(0, 10);
    const desc = decodeXmlEntities((entry.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || '');
    return {
      youtubeId: vid,
      title,
      publishedAt: published,
      duration: 'Lecture',
      module: inferModule(title),
      description: desc,
      channelName
    };
  }).filter((v) => v.youtubeId);
}

async function fetchVideoTranscript(videoId) {
  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    const html = await watchRes.text();
    const captionMatch = html.match(/"captionTracks":(\[.*?\])/);
    if (!captionMatch) return null;

    const tracks = JSON.parse(captionMatch[1]);
    if (!tracks || tracks.length === 0) return null;

    const enTrack = tracks.find((t) => t.languageCode && t.languageCode.startsWith('en')) || tracks[0];
    const captionRes = await fetch(enTrack.baseUrl);
    const captionXml = await captionRes.text();

    const lines = [...captionXml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)]
      .map((m) => decodeXmlEntities(m[1]).trim())
      .filter(Boolean);

    return lines.length > 0 ? lines.join(' ') : null;
  } catch {
    return null;
  }
}

// GET /api/youtube/channel
router.get('/channel', requireAuth, async (req, res) => {
  const channelUrl = getConfiguredChannelUrl();
  const isDefaultChannel = channelUrl.toLowerCase().includes('electriccircuitanalysis7159');

  try {
    const channelId = await resolveChannelId(channelUrl);
    let liveVideos = [];
    if (channelId) {
      liveVideos = await fetchChannelRssVideos(channelId);
    }

    const mergedMap = new Map();
    for (const v of liveVideos) {
      mergedMap.set(v.youtubeId, v);
    }
    if (isDefaultChannel || mergedMap.size === 0) {
      for (const c of CURATED_CHANNEL_VIDEOS) {
        if (!mergedMap.has(c.youtubeId)) {
          mergedMap.set(c.youtubeId, {
            ...c,
            channelName: 'ACEW Edu Videos - Electric Circuit Analysis'
          });
        } else {
          const existing = mergedMap.get(c.youtubeId);
          mergedMap.set(c.youtubeId, { ...c, ...existing, duration: c.duration, module: c.module });
        }
      }
    }

    const videos = Array.from(mergedMap.values());
    res.json({
      channelUrl,
      channelName: videos[0]?.channelName || 'ACEW Edu Videos - Electric Circuit Analysis',
      videos
    });
  } catch (err) {
    console.error('YouTube channel fetch error:', err.message);
    res.json({
      channelUrl,
      channelName: 'ACEW Edu Videos - Electric Circuit Analysis',
      videos: CURATED_CHANNEL_VIDEOS
    });
  }
});

// PUT /api/youtube/channel — Staff ONLY can update the official course channel URL
router.put('/channel', requireAuth, requireStaff, (req, res) => {
  const { channelUrl } = req.body;
  if (!channelUrl || !channelUrl.includes('youtube.com')) {
    return res.status(400).json({ error: 'Please provide a valid YouTube channel URL.' });
  }
  db.prepare('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)').run('youtube_channel_url', channelUrl.trim());
  res.json({ channelUrl: channelUrl.trim() });
});

// GET /api/youtube/transcript/:videoId
router.get('/transcript/:videoId', requireAuth, async (req, res) => {
  const { videoId } = req.params;
  const transcript = await fetchVideoTranscript(videoId);
  const curated = CURATED_CHANNEL_VIDEOS.find((v) => v.youtubeId === videoId);

  res.json({
    videoId,
    transcript: transcript || curated?.transcriptFallback || '',
    source: transcript ? 'youtube_captions' : 'lecture_notes'
  });
});

module.exports = router;
