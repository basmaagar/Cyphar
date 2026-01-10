const express = require('express');
const cors = require('cors');
const axios = require('axios');
const neo4j = require('neo4j-driver');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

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
  const { limit = 20, time_range = 'medium_term' } = req.query; // Default to 20, respect limit parameter

  console.log('Top tracks request - limit:', limit, 'time_range:', time_range);

  try {
    const response = await axios.get(
      `https://api.spotify.com/v1/me/top/tracks?limit=${limit}&time_range=${time_range}`,
      { headers: { Authorization: authorization } }
    );
    console.log('Spotify returned', response.data.items?.length || 0, 'tracks');
    res.json(response.data);
  } catch (error) {
    console.error('Top tracks error:', error.response?.data);
    res.status(500).json({ error: 'Failed to fetch top tracks' });
  }
});

app.get('/api/top-artists', async (req, res) => {
  const { authorization } = req.headers;
  const { limit = 20, time_range = 'medium_term' } = req.query; // Default to 20, respect limit parameter

  try {
    const response = await axios.get(
      `https://api.spotify.com/v1/me/top/artists?limit=${limit}&time_range=${time_range}`,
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
  
  console.log('Store preferences request size:', JSON.stringify(req.body).length, 'bytes');
  console.log('Number of tracks received:', topTracks?.length || 0);
  
  const session = driver.session();

  try {
    await session.executeWrite(async tx => {
      // Créer l'utilisateur
      await tx.run(
        `MERGE (u:User {spotifyId: $userId})
         SET u.lastSync = datetime()`,
        { userId }
      );

      // Réduire le nombre de tracks et utiliser moins de données
      const limitedTracks = topTracks.slice(0, 20); // Only top 20 tracks
      const simplifiedTracks = limitedTracks.map(t => ({
        id: t.id,
        name: t.name,
        popularity: t.popularity || 50
      }));

      // Insérer les tracks avec UNWIND (optimisé)
      await tx.run(
        `
        UNWIND $tracks as track
        
        // Créer le User
        MERGE (u:User {spotifyId: $userId})
        
        // Matcher le track dans votre dataset par ID exact si possible, sinon par nom
        WITH u, track
        MATCH (t:Track)
        WHERE t.id = track.id OR toLower(t.name) CONTAINS toLower(track.name)
        WITH u, t, track
        LIMIT 1
        
        // Créer la relation LIKES
        MERGE (u)-[l:LIKES]->(t)
        SET l.score = track.popularity,
            l.timestamp = datetime()
        `,
        { 
          userId, 
          tracks: simplifiedTracks
        }
      );
    });

    // Vérifier automatiquement le statut FAN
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
    console.log('Getting recommendations for user:', userId);
    
    const result = await session.run(
      `
      // Trouver les genres que l'utilisateur aime
      MATCH (u:User {spotifyId: $userId})-[:LIKES]->(liked:Track)-[:BELONGS_TO]->(g:Genre)
      WITH u, COLLECT(DISTINCT g) as likedGenres
      
      // Recommander des tracks du même genre avec artistes et images
      UNWIND likedGenres as genre
      MATCH (genre)<-[:BELONGS_TO]-(rec:Track)
      OPTIONAL MATCH (rec)-[:PERFORMED]-(a:Artist)
      WHERE NOT EXISTS { MATCH (u)-[:LIKES]->(rec) }
        AND rec.popularity > 30
      
      WITH rec, COLLECT(DISTINCT a) as artists, COUNT(DISTINCT genre) as genreMatch
      RETURN rec.id as id, 
             rec.title as name, 
             rec.popularity as popularity,
             rec.year as year,
             rec.imageUrl as imageUrl,
             [artist in artists | artist.name] as artists,
             genreMatch
      ORDER BY genreMatch DESC, popularity DESC
      LIMIT 30
      `,
      { userId }
    );

    let recommendations = result.records.map(record => ({
      id: record.get('id'),
      name: record.get('name'),
      popularity: record.get('popularity'),
      year: record.get('year')?.low || record.get('year') || null,
      artists: record.get('artists'),
      genreMatch: record.get('genreMatch').toNumber(),
      // Ne pas générer d'images - laisser le frontend faire le travail
    }));

    console.log('Found recommendations:', recommendations.length);

    // Si aucune recommandation, retourner des tracks populaires
    if (recommendations.length === 0) {
      console.log('No personalized recommendations, returning popular tracks');
      
      // First, let's check what relationships exist
      const relCheck = await session.run(
        `
        MATCH (t:Track)-[r]-(a)
        RETURN type(r) as relationship, labels(a)[0] as targetLabel, count(*) as count
        ORDER BY count DESC
        LIMIT 10
        `
      );
      console.log('Track relationships found:', relCheck.records.map(r => ({
        relationship: r.get('relationship'),
        targetLabel: r.get('targetLabel'),
        count: r.get('count').toNumber()
      })));
      
      const fallbackResult = await session.run(
        `
        MATCH (t:Track)
        WHERE t.popularity > 70
        OPTIONAL MATCH (t)-[:PERFORMED]-(a:Artist)
        RETURN t.id as id, 
               t.title as name, 
               t.popularity as popularity,
               t.year as year,
               t.imageUrl as imageUrl,
               [artist in COLLECT(a) | artist.name] as artists,
               1 as genreMatch
        ORDER BY t.popularity DESC
        LIMIT 10
        `
      );

      const fallbackRecs = fallbackResult.records.map(record => ({
        id: record.get('id'),
        name: record.get('name') || `Track ${record.get('id')}`,
        popularity: record.get('popularity'),
        year: record.get('year')?.low || record.get('year') || null,
        artists: record.get('artists'),
        genreMatch: record.get('genreMatch').toNumber(),
        // Ne pas générer d'images - laisser le frontend faire le travail
      }));

      console.log('Fallback recommendations:', fallbackRecs.length);
      console.log('Sample recommendation:', fallbackRecs[0]);
      res.json(fallbackRecs);
    } else {
      res.json(recommendations);
    }
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// Générer une URL d'image Spotify valide basée sur l'ID du track
function generateSpotifyImageUrl(trackId) {
  // Utiliser une URL d'image placeholder qui fonctionne
  return `https://picsum.photos/300/300?random=${trackId}`;
}

// Alternative: utiliser l'API Spotify pour obtenir les vraies images ET caractéristiques audio
async function getSpotifyTrackInfo(trackId, accessToken) {
  try {
    const axios = require('axios');
    
    // Obtenir les infos de base du track
    const trackResponse = await axios.get(`https://api.spotify.com/v1/tracks/${trackId}`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    
    // Obtenir les caractéristiques audio
    let audioFeatures = null;
    try {
      const audioResponse = await axios.get(`https://api.spotify.com/v1/audio-features/${trackId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      audioFeatures = audioResponse.data;
    } catch (audioError) {
      console.log('Audio features not available for track:', trackId);
    }
    
    if (trackResponse.data && trackResponse.data.album && trackResponse.data.album.images) {
      // Debug logging
      console.log('Track release_date:', trackResponse.data.album.release_date);
      console.log('Album release_date:', trackResponse.data.album.release_date);
      console.log('Album name:', trackResponse.data.album.name);
      
      return {
        name: trackResponse.data.name,
        artists: trackResponse.data.artists.map(a => a.name),
        album: {
          images: trackResponse.data.album.images,
          release_date: trackResponse.data.album.release_date,
          name: trackResponse.data.album.name
        },
        // Caractéristiques audio (depuis audio features ou valeurs par défaut)
        energy: audioFeatures?.energy || 0.5,
        danceability: audioFeatures?.danceability || 0.5,
        valence: audioFeatures?.valence || 0.5,
        tempo: audioFeatures?.tempo || 120,
        acousticness: audioFeatures?.acousticness || 0.5,
        instrumentalness: audioFeatures?.instrumentalness || 0.5,
        liveness: audioFeatures?.liveness || 0.5,
        speechiness: audioFeatures?.speechiness || 0.5,
        year: trackResponse.data.album?.release_date ? new Date(trackResponse.data.album.release_date).getFullYear() : null,
        popularity: trackResponse.data.popularity || 0,
        duration_ms: trackResponse.data.duration_ms || 0,
        explicit: trackResponse.data.explicit || false,
        track_number: trackResponse.data.track_number || 0
      };
    }
  } catch (error) {
    console.log('Spotify API error for track', trackId, error.message);
  }
  return null;
}

// ============================================
// SPOTIFY TRACK INFO WITH IMAGES
// ============================================
app.get('/api/track-info/:trackId', async (req, res) => {
  const { trackId } = req.params;
  const { authorization } = req.headers;

  if (!authorization) {
    return res.status(401).json({ error: 'Spotify token required' });
  }

  try {
    const trackInfo = await getSpotifyTrackInfo(trackId, authorization.replace('Bearer ', ''));
    
    if (trackInfo) {
      res.json(trackInfo);
    } else {
      // Fallback avec placeholder
      res.json({
        name: `Track ${trackId}`,
        artists: ['Unknown Artist'],
        album: {
          images: [{ url: generateSpotifyImageUrl(trackId) }]
        }
      });
    }
  } catch (error) {
    console.error('Track info error:', error);
    res.status(500).json({ error: 'Failed to fetch track info' });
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