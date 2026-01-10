const express = require('express');
const cors = require('cors');
const axios = require('axios');
const neo4j = require('neo4j-driver');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// ============================================
// NEO4J CONNECTION
// ============================================
const driver = neo4j.driver(
  process.env.NEO4J_URI,
  neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
);

app.locals.driver = driver;

// Test de connexion
driver.verifyConnectivity()
  .then(() => console.log('✅ Neo4j connected'))
  .catch(err => console.error('❌ Neo4j connection failed:', err));

// ============================================
// ROUTES ACADÉMIQUES (Vos 5 requêtes)
// ============================================
const academicRoutes = require('./routes/academic');
app.use('/api/academic', academicRoutes);

// ============================================
// SPOTIFY OAUTH
// ============================================
app.get('/callback', (req, res) => {
  res.sendFile(__dirname + '/callback.html');
});

app.get('/auth/spotify', (req, res) => {
  const { redirect_uri, force_reauth } = req.query;
  const scopes = 'user-top-read user-read-private user-read-email user-read-recently-played';
  
  const authUrl = `https://accounts.spotify.com/authorize?` +
    `client_id=${process.env.SPOTIFY_CLIENT_ID}` +
    `&response_type=code` +
    `&redirect_uri=${encodeURIComponent(redirect_uri)}` +
    `&scope=${encodeURIComponent(scopes)}` +
    (force_reauth ? '&show_dialog=true' : '');
  
  res.json({ authUrl });
});

app.post('/auth/spotify/callback', async (req, res) => {
  const { code, redirectUri, redirect_uri } = req.body;
  
  // Handle both redirectUri and redirect_uri (different naming conventions)
  const finalRedirectUri = redirectUri || redirect_uri;

  console.log('=== BACKEND TOKEN EXCHANGE DEBUG ===');
  console.log('Code received:', code);
  console.log('Redirect URI:', finalRedirectUri);
  console.log('Redirect URI length:', finalRedirectUri?.length || 'undefined');
  console.log('Redirect URI chars:', finalRedirectUri ? Array.from(finalRedirectUri) : 'undefined');
  console.log('Client ID:', process.env.SPOTIFY_CLIENT_ID);
  console.log('Client Secret exists:', !!process.env.SPOTIFY_CLIENT_SECRET);

  try {
    const requestBody = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: finalRedirectUri,
    });
    
    console.log('Request body:', requestBody.toString());
    console.log('Request URL:', 'https://accounts.spotify.com/api/token');
    
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      requestBody,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(
            `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
          ).toString('base64')}`,
        },
      }
    );

    console.log('Spotify API response:', response.data);
    console.log('Spotify API status:', response.status);

    const { access_token, refresh_token, expires_in } = response.data;
    
    res.json({ 
      access_token, 
      refresh_token, 
      expires_in,
      token_type: 'Bearer'
    });
  } catch (error) {
    console.error('Spotify token exchange error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

app.post('/auth/refresh', async (req, res) => {
  const { refresh_token } = req.body;

  try {
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refresh_token,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(
            `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
          ).toString('base64')}`,
        },
      }
    );

    const { access_token, refresh_token: new_refresh_token, expires_in } = response.data;
    
    res.json({ 
      access_token, 
      refresh_token: new_refresh_token || refresh_token, // Spotify may not return new refresh token
      expires_in,
      token_type: 'Bearer'
    });
  } catch (error) {
    console.error('Refresh error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Token refresh failed' });
  }
});

// ============================================
// SPOTIFY API ROUTES
// ============================================
app.get('/api/top-tracks', async (req, res) => {
  const { authorization } = req.headers;

  try {
    const response = await axios.get(
      'https://api.spotify.com/v1/me/top/tracks?limit=50&time_range=medium_term',
      { headers: { Authorization: authorization } }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Top tracks error:', error.response?.data);
    res.status(500).json({ error: 'Failed to fetch top tracks' });
  }
});

app.get('/api/top-artists', async (req, res) => {
  const { authorization } = req.headers;

  try {
    const response = await axios.get(
      'https://api.spotify.com/v1/me/top/artists?limit=50&time_range=medium_term',
      { headers: { Authorization: authorization } }
    );
    res.json(response.data);
  } catch (error) {
    console.error('Top artists error:', error.response?.data);
    res.status(500).json({ error: 'Failed to fetch top artists' });
  }
});

app.get('/api/me', async (req, res) => {
  const { authorization } = req.headers;

  try {
    const response = await axios.get('https://api.spotify.com/v1/me', {
      headers: { Authorization: authorization }
    });
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// ============================================
// NEO4J - STORE USER PREFERENCES (OPTIMISÉ)
// ============================================
app.post('/api/store-preferences', async (req, res) => {
  const { userId, topTracks, topArtists } = req.body;
  const session = driver.session();

  try {
    await session.executeWrite(async tx => {
      // Créer l'utilisateur
      await tx.run(
        `MERGE (u:User {spotifyId: $userId})
         SET u.lastSync = datetime()`,
        { userId }
      );

      // Insérer les tracks avec UNWIND (BEAUCOUP plus rapide)
      await tx.run(
        `
        UNWIND $tracks as track
        
        // Créer le User
        MERGE (u:User {spotifyId: $userId})
        
        // Matcher le track dans votre dataset par nom (approximatif)
        MATCH (t:Track)
        WHERE toLower(t.name) CONTAINS toLower(track.name)
        WITH u, t, track
        LIMIT 1
        
        // Créer la relation LIKES
        MERGE (u)-[l:LIKES]->(t)
        SET l.score = track.popularity,
            l.timestamp = datetime()
        `,
        { 
          userId, 
          tracks: topTracks.map(t => ({
            name: t.name,
            popularity: t.popularity || 50
          }))
        }
      );
    });

    // Vérifier automatiquement le statut FAN
    await axios.post(`http://localhost:${process.env.PORT}/api/academic/user/check-fan-status`, 
      { userId }
    );

    res.json({ success: true, message: 'Preferences stored' });
  } catch (error) {
    console.error('Store error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// RECOMMANDATIONS BASÉES SUR VOTRE DATASET
// ============================================
app.get('/api/recommendations', async (req, res) => {
  const { userId } = req.query;
  const session = driver.session();

  try {
    const result = await session.run(
      `
      // Trouver les genres que l'utilisateur aime
      MATCH (u:User {spotifyId: $userId})-[:LIKES]->(liked:Track)-[:BELONGS_TO]->(g:Genre)
      WITH u, COLLECT(DISTINCT g) as likedGenres
      
      // Recommander des tracks du même genre
      UNWIND likedGenres as genre
      MATCH (genre)<-[:BELONGS_TO]-(rec:Track)
      WHERE NOT EXISTS { MATCH (u)-[:LIKES]->(rec) }
        AND rec.popularity > 30
      
      WITH rec, COUNT(DISTINCT genre) as genreMatch
      RETURN rec.id as id, 
             rec.name as name, 
             rec.popularity as popularity,
             genreMatch
      ORDER BY genreMatch DESC, popularity DESC
      LIMIT 30
      `,
      { userId }
    );

    const recommendations = result.records.map(record => ({
      id: record.get('id'),
      name: record.get('name'),
      popularity: record.get('popularity'),
      genreMatch: record.get('genreMatch').toNumber()
    }));

    res.json(recommendations);
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// HEALTH CHECK & TEST ROUTES
// ============================================
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Music Recommender API is running',
    timestamp: new Date().toISOString()
  });
});

app.get('/test-db', async (req, res) => {
  const session = driver.session();
  try {
    const result = await session.run(
      `MATCH (n) RETURN count(n) as count, labels(n)[0] as type`
    );
    res.json({ 
      success: true, 
      data: result.records.map(r => ({
        type: r.get('type'),
        count: r.get('count').toNumber()
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// START SERVER
// ============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  Music Recommender Backend          ║
║  Server: http://localhost:${PORT}     ║
║  Mobile: http://192.168.x.x:${PORT}  ║
╚════════════════════════════════════════╝
`);
console.log(' Test routes:');
console.log(`   - http://localhost:${PORT}/health`);
console.log(`   - http://localhost:${PORT}/test-db`);
console.log(`   - http://localhost:${PORT}/api/academic/stats/overview`);
console.log(`   - http://localhost:${PORT}/auth/spotify`);
});

process.on('exit', () => {
driver.close();
});