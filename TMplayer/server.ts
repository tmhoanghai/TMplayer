import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import axios from 'axios';
import dotenv from 'dotenv';
import yts from 'yt-search';

dotenv.config();

const app = express();
const PORT = 3000;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const ZENSERP_API_KEY = process.env.ZENSERP_API_KEY;

app.use(express.json());

// YouTube Search API Proxy (Using yt-search for no-API-key support)
app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query is required' });

  // 1. Prioritize Official YouTube API if key is provided
  if (YOUTUBE_API_KEY && YOUTUBE_API_KEY !== 'MY_YOUTUBE_API_KEY' && YOUTUBE_API_KEY.length > 5) {
    try {
      console.log(`Attempting direct YouTube API search for: ${q}`);
      const response = await axios.get('https://www.googleapis.com/youtube/v3/search', {
        params: {
          part: 'snippet',
          maxResults: 15,
          q: q,
          type: 'video',
          key: YOUTUBE_API_KEY,
          videoCategoryId: '10', // Music category
        },
      });

      if (response.data.items && response.data.items.length > 0) {
        const items = response.data.items.map((item: any) => ({
          id: item.id.videoId,
          title: item.snippet.title,
          thumbnail: item.snippet.thumbnails.high.url,
          channelTitle: item.snippet.channelTitle,
        }));

        console.log(`YouTube API found ${items.length} results`);
        return res.json(items);
      }
    } catch (error: any) {
      const errorData = error.response?.data;
      console.error('YouTube Search Error:', JSON.stringify(errorData) || error.message);
      // Fall through to other methods if this fails
    }
  }

  // 2. Try yt-search as first fallback
  try {
    console.log(`Searching with yt-search fallback: ${q}`);
    const r = await yts(q as string);
    const videos = r.videos.slice(0, 15);
    
    if (videos.length > 0) {
      const items = videos.map((v: any) => ({
        id: v.videoId,
        title: v.title,
        thumbnail: v.thumbnail || v.image,
        channelTitle: v.author?.name || 'YouTube',
      }));
      console.log(`yt-search found ${items.length} results`);
      return res.json(items);
    }
  } catch (error: any) {
    console.error('yt-search Error:', error.message);
  }

  // 3. Try Zenserp as final fallback
  if (ZENSERP_API_KEY && ZENSERP_API_KEY !== 'MY_ZENSERP_API_KEY' && ZENSERP_API_KEY.length > 5) {
    try {
      console.log(`Attempting Zenserp search for: ${q}`);
      const response = await axios.get('https://app.zenserp.com/api/v2/search', {
        params: {
          q: q,
          search_engine: 'youtube_search',
          apikey: ZENSERP_API_KEY,
        },
      });

      if (response.data.youtube_results) {
        const items = response.data.youtube_results.map((item: any) => ({
          id: item.video_id || item.videoId,
          title: item.title,
          thumbnail: item.thumbnail,
          channelTitle: item.channel || item.channelTitle || 'YouTube',
        }));
        console.log(`Zenserp found ${items.length} results`);
        return res.json(items);
      } else if (response.data.video_results) {
        // Some Zenserp versions might use video_results
        const items = response.data.video_results.map((item: any) => ({
          id: item.video_id || item.videoId,
          title: item.title,
          thumbnail: item.thumbnail,
          channelTitle: item.channel || item.channelTitle || 'YouTube',
        }));
        console.log(`Zenserp found ${items.length} results (video_results)`);
        return res.json(items);
      } else {
        console.warn('Zenserp returned no results keys', Object.keys(response.data));
      }
    } catch (error: any) {
      const errorData = error.response?.data;
      console.error('Zenserp Search Error:', errorData || error.message);
    }
  }

  const message = 'Search failed. Please try again later.';
  
  res.status(500).json({ error: message });
});

// YouTube Suggestions API Proxy
app.get('/api/suggestions', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query is required' });

  try {
    // This is a common public endpoint for YouTube suggestions
    const response = await axios.get(`http://suggestqueries.google.com/complete/search?client=youtube&ds=yt&client=firefox&q=${encodeURIComponent(q as string)}`);
    // Response format: ["query", ["suggestion1", "suggestion2", ...]]
    res.json(response.data[1]);
  } catch (error: any) {
    console.error('Suggestions Error:', error.message);
    res.json([]);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
