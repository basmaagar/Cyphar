const express = require('express');
const router = express.Router();

// ============================================
// REQUÊTE 1: Shortest Path entre deux artistes
// ============================================
router.get('/path/:artistA/:artistB', async (req, res) => {
  const { artistA, artistB } = req.params;
  const session = req.app.locals.driver.session();

  try {
    const result = await session.run(
      `
      MATCH (a1:Artist), (a2:Artist)
      WHERE toLower(a1.name) CONTAINS toLower($artistA)
        AND toLower(a2.name) CONTAINS toLower($artistB)
      
      WITH a1, a2
      LIMIT 1
      
      // Chemin via genres partagés et collaborations
      MATCH path = shortestPath((a1)-[:BELONGS_TO|PERFORMED*..8]-(a2))
      
      RETURN [node in nodes(path) | {
        id: COALESCE(node.id, node.name), 
        name: node.name, 
        type: labels(node)[0]
      }] as path,
      length(path) as distance,
      a1.name as artist1,
      a2.name as artist2
      `,
      { artistA, artistB }
    );

    if (result.records.length === 0) {
      return res.json({ 
        found: false, 
        message: 'Aucun chemin trouvé entre ces artistes' 
      });
    }

    const record = result.records[0];
    res.json({
      found: true,
      artist1: record.get('artist1'),
      artist2: record.get('artist2'),
      path: record.get('path'),
      distance: record.get('distance').toNumber(),
      explanation: "Chemin via genres musicaux et collaborations"
    });
  } catch (error) {
    console.error('Path error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// REQUÊTE 2: Agrégation - Top Genres par Centralité
// ============================================
router.get('/stats/top-genres', async (req, res) => {
  const session = req.app.locals.driver.session();

  try {
    const result = await session.run(
      `
      MATCH (g:Genre)<-[:BELONGS_TO]-(a:Artist)-[:PERFORMED]->(t:Track)
      WITH g, 
           COUNT(DISTINCT t) as trackCount, 
           COUNT(DISTINCT a) as artistCount,
           AVG(t.popularity) as avgPopularity
      RETURN g.name as genre, 
             trackCount, 
             artistCount,
             avgPopularity,
             trackCount * artistCount as centralityScore
      ORDER BY centralityScore DESC
      LIMIT 15
      `
    );

    const genres = result.records.map(record => ({
      genre: record.get('genre'),
      trackCount: record.get('trackCount').toNumber(),
      artistCount: record.get('artistCount').toNumber(),
      avgPopularity: record.get('avgPopularity'),
      centralityScore: record.get('centralityScore').toNumber()
    }));

    res.json({ success: true, count: genres.length, genres });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// REQUÊTE 3: Filtrée - Recommandations par Experts
// ============================================
router.get('/recommendations/experts', async (req, res) => {
  const { userId, genre } = req.query;

  if (!userId || !genre) {
    return res.status(400).json({ error: 'userId and genre are required' });
  }

  const session = req.app.locals.driver.session();

  try {
    const result = await session.run(
      `
      // Identifier les experts (>50 likes)
      MATCH (expert:User)-[l:LIKES]->(t:Track)
      WITH expert, COUNT(l) as likeCount
      WHERE likeCount >= 50
      
      // Tracks du genre aimés par les experts
      MATCH (expert)-[:LIKES]->(rec:Track)<-[:PERFORMED]-(a:Artist)-[:BELONGS_TO]->(g:Genre {name: $genre})
      WHERE NOT EXISTS {
        MATCH (u:User {spotifyId: $userId})-[:LIKES]->(rec)
      }
      
      RETURN DISTINCT rec.id as id, 
                      rec.name as name, 
                      rec.popularity as popularity,
                      a.name as artistName,
                      COUNT(DISTINCT expert) as expertCount
      ORDER BY expertCount DESC, popularity DESC
      LIMIT 20
      `,
      { userId, genre }
    );

    const recommendations = result.records.map(record => ({
      id: record.get('id'),
      name: record.get('name'),
      artist: record.get('artistName'),
      popularity: record.get('popularity'),
      expertCount: record.get('expertCount').toNumber()
    }));

    res.json({ success: true, genre, count: recommendations.length, recommendations });
  } catch (error) {
    console.error('Expert recommendations error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// REQUÊTE 4: Modification Conditionnelle - FAN_DE
// ============================================
router.post('/user/check-fan-status', async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }

  const session = req.app.locals.driver.session();

  try {
    const result = await session.run(
      `
      // Trouver les artistes avec 3+ tracks aimés
      MATCH (u:User {spotifyId: $userId})-[:LIKES]->(t:Track)<-[:PERFORMED]-(a:Artist)
      WITH u, a, COUNT(t) as tracksLiked
      WHERE tracksLiked >= 3 
        AND NOT EXISTS { MATCH (u)-[:FAN_DE]->(a) }
      
      // Créer la relation FAN_DE
      MERGE (u)-[r:FAN_DE {
        createdAt: datetime(), 
        trackCount: tracksLiked
      }]->(a)
      
      RETURN a.name as artistName, tracksLiked
      ORDER BY tracksLiked DESC
      `,
      { userId }
    );

    const newFans = result.records.map(record => ({
      artist: record.get('artistName'),
      trackCount: record.get('tracksLiked').toNumber()
    }));

    res.json({ 
      success: true, 
      message: `${newFans.length} nouvelle(s) relation(s) FAN_DE créée(s)`,
      count: newFans.length,
      fans: newFans
    });
  } catch (error) {
    console.error('Fan status error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// REQUÊTE 5: Filtrage - Experts par Genre
// ============================================
router.get('/users/experts/:genre', async (req, res) => {
  const { genre } = req.params;
  const session = req.app.locals.driver.session();

  try {
    const result = await session.run(
      `
      MATCH (u:User)-[:LIKES]->(t:Track)<-[:PERFORMED]-(a:Artist)-[:BELONGS_TO]->(g:Genre {name: $genre})
      WITH u, COUNT(DISTINCT t) as genreExpertise
      WHERE genreExpertise >= 20
      RETURN u.spotifyId as userId, 
             genreExpertise
      ORDER BY genreExpertise DESC
      LIMIT 30
      `,
      { genre }
    );

    const experts = result.records.map(record => ({
      userId: record.get('userId'),
      expertise: record.get('genreExpertise').toNumber()
    }));

    res.json({ 
      success: true,
      genre, 
      totalExperts: experts.length, 
      experts 
    });
  } catch (error) {
    console.error('Experts error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// BONUS: Vue d'ensemble du Dataset
// ============================================
router.get('/stats/overview', async (req, res) => {
  const session = req.app.locals.driver.session();

  try {
    const result = await session.run(
      `
      MATCH (g:Genre)<-[:BELONGS_TO]-(a:Artist)-[:PERFORMED]->(t:Track)
      RETURN 
        COUNT(DISTINCT t) as totalTracks,
        COUNT(DISTINCT a) as totalArtists,
        COUNT(DISTINCT g) as totalGenres,
        AVG(t.popularity) as avgPopularity,
        AVG(t.energy) as avgEnergy,
        AVG(t.danceability) as avgDanceability
      `
    );

    const record = result.records[0];
    res.json({
      success: true,
      stats: {
        totalTracks: record.get('totalTracks').toNumber(),
        totalArtists: record.get('totalArtists').toNumber(),
        totalGenres: record.get('totalGenres').toNumber(),
        avgPopularity: record.get('avgPopularity'),
        avgEnergy: record.get('avgEnergy'),
        avgDanceability: record.get('avgDanceability')
      }
    });
  } catch (error) {
    console.error('Overview error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// BONUS: Artistes similaires (même genre)
// ============================================
router.get('/similar-artists/:artistName', async (req, res) => {
  const { artistName } = req.params;
  const session = req.app.locals.driver.session();

  try {
    const result = await session.run(
      `
      // Trouver l'artiste
      MATCH (a1:Artist)
      WHERE toLower(a1.name) CONTAINS toLower($artistName)
      WITH a1
      LIMIT 1
      
      // Trouver le genre
      MATCH (a1)-[:BELONGS_TO]->(g:Genre)
      
      // Autres artistes du même genre
      MATCH (g)<-[:BELONGS_TO]-(a2:Artist)
      WHERE a2 <> a1
      
      OPTIONAL MATCH (a2)-[:PERFORMED]->(t:Track)
      WITH a2, COUNT(t) as trackCount
      RETURN a2.name as artistName, trackCount
      ORDER BY trackCount DESC
      LIMIT 10
      `,
      { artistName }
    );

    const similarArtists = result.records.map(record => ({
      name: record.get('artistName'),
      trackCount: record.get('trackCount').toNumber()
    }));

    res.json({ 
      success: true,
      originalArtist: artistName, 
      count: similarArtists.length,
      similarArtists 
    });
  } catch (error) {
    console.error('Similar artists error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// GLOBAL SEARCH
// ============================================
router.get('/search/:query', async (req, res) => {
  const { query } = req.params;
  const { type = 'all' } = req.query;
  const session = req.app.locals.driver.session();

  try {
    let tracks = [];
    let artists = [];
    let genres = [];

    if (type === 'all' || type === 'tracks') {
      // Recherche de titres
      const trackResult = await session.run(
        `
        MATCH (t:Track)
        WHERE toLower(t.name) CONTAINS toLower($query)
        OPTIONAL MATCH (t)<-[:PERFORMED]-(a:Artist)
        RETURN t.id as id, t.name as name, 'track' as type, 
               a.name as artist, a.id as artistId, 
               t.image as image, t.preview as preview
        LIMIT 10
        `,
        { query }
      );

      tracks = trackResult.records.map(record => ({
        id: record.get('id'),
        name: record.get('name'),
        type: record.get('type'),
        artist: record.get('artist'),
        artistId: record.get('artistId'),
        image: record.get('image'),
        preview: record.get('preview')
      }));
    }

    if (type === 'all' || type === 'artists') {
      // Recherche d'artistes
      const artistResult = await session.run(
        `
        MATCH (artist:Artist)
        WHERE toLower(artist.name) CONTAINS toLower($query)
        OPTIONAL MATCH (artist)-[:PERFORMED]->(track:Track)
        RETURN artist.id as id, artist.name as name, 'artist' as type,
               COUNT(track) as trackCount, artist.image as image
        LIMIT 5
        `,
        { query }
      );

      artists = artistResult.records.map(record => ({
        id: record.get('id'),
        name: record.get('name'),
        type: record.get('type'),
        trackCount: record.get('trackCount').toNumber(),
        image: record.get('image')
      }));
    }

    if (type === 'all' || type === 'genres') {
      // Recherche de genres
      const genreResult = await session.run(
        `
        MATCH (g:Genre)
        WHERE toLower(g.name) CONTAINS toLower($query)
        OPTIONAL MATCH (g)<-[:BELONGS_TO]-(genreArtist:Artist)
        OPTIONAL MATCH (genreArtist)-[:PERFORMED]->(genreTrack:Track)
        RETURN g.id as id, g.name as name, 'genre' as type,
               COUNT(DISTINCT genreArtist) as artistCount, 
               COUNT(genreTrack) as trackCount
        LIMIT 5
        `,
        { query }
      );

      genres = genreResult.records.map(record => ({
        id: record.get('id'),
        name: record.get('name'),
        type: record.get('type'),
        artistCount: record.get('artistCount').toNumber(),
        trackCount: record.get('trackCount').toNumber()
      }));
    }
    
    const allResults = [...tracks, ...artists, ...genres];

    res.json({
      success: true,
      query,
      type,
      totalResults: allResults.length,
      results: allResults,
      counts: {
        tracks: tracks.length,
        artists: artists.length,
        genres: genres.length
      }
    });
  } catch (error) {
    console.error('Global search error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// SMART SEARCH - Recherche Intelligente
// ============================================
router.get('/smart-search/:query', async (req, res) => {
  const { query } = req.params;
  const session = req.app.locals.driver.session();

  try {
    console.log('Smart search for:', query);
    
    // 1. Recherche exacte d'abord (match parfait)
    const exactTrackResult = await session.run(`
      MATCH (t:Track)
      WHERE toLower(t.name) = toLower($query)
      OPTIONAL MATCH (t)<-[:PERFORMED]-(a:Artist)
      RETURN t.id as id, t.name as name, 'track' as type, 
             a.name as artist, a.id as artistId, 
             t.image as image, t.preview as preview, 1 as exactMatch
      LIMIT 5
    `, { query });

    const exactArtistResult = await session.run(`
      MATCH (a:Artist)
      WHERE toLower(a.name) = toLower($query)
      OPTIONAL MATCH (a)-[:PERFORMED]->(t:Track)
      RETURN a.id as id, a.name as name, 'artist' as type,
             COUNT(t) as trackCount, a.image as image, 1 as exactMatch
      LIMIT 5
    `, { query });

    // 2. Recherche par similarité (contient) - version simplifiée
    const similarTrackResult = await session.run(`
      MATCH (t:Track)
      WHERE toLower(t.name) CONTAINS toLower($query)
      OPTIONAL MATCH (t)<-[:PERFORMED]-(a:Artist)
      RETURN t.id as id, t.name as name, 'track' as type, 
             a.name as artist, a.id as artistId, 
             t.image as image, t.preview as preview
      ORDER BY t.popularity DESC
      LIMIT 10
    `, { query });

    const similarArtistResult = await session.run(`
      MATCH (a:Artist)
      WHERE toLower(a.name) CONTAINS toLower($query)
      OPTIONAL MATCH (a)-[:PERFORMED]->(t:Track)
      RETURN a.id as id, a.name as name, 'artist' as type,
             COUNT(t) as trackCount, a.image as image
      ORDER BY a.name
      LIMIT 5
    `, { query });

    // 3. Combiner et structurer les résultats
    const allResults = [
      ...exactTrackResult.records.map(record => ({ 
        id: record.get('id'),
        name: record.get('name'),
        type: record.get('type'),
        artist: record.get('artist'),
        artistId: record.get('artistId'),
        image: record.get('image'),
        preview: record.get('preview'),
        matchType: 'exact', 
        relevance: 1.0 
      })),
      ...exactArtistResult.records.map(record => ({ 
        id: record.get('id'),
        name: record.get('name'),
        type: record.get('type'),
        trackCount: record.get('trackCount')?.toNumber() || 0,
        image: record.get('image'),
        matchType: 'exact', 
        relevance: 1.0 
      })),
      ...similarTrackResult.records.map(record => ({ 
        id: record.get('id'),
        name: record.get('name'),
        type: record.get('type'),
        artist: record.get('artist'),
        artistId: record.get('artistId'),
        image: record.get('image'),
        preview: record.get('preview'),
        matchType: 'similar', 
        relevance: 0.8 
      })),
      ...similarArtistResult.records.map(record => ({ 
        id: record.get('id'),
        name: record.get('name'),
        type: record.get('type'),
        trackCount: record.get('trackCount')?.toNumber() || 0,
        image: record.get('image'),
        matchType: 'similar', 
        relevance: 0.8 
      }))
    ];

    // Trier par pertinence (exact match first, puis score de similarité)
    allResults.sort((a, b) => {
      if (a.matchType === 'exact' && b.matchType !== 'exact') return -1;
      if (a.matchType !== 'exact' && b.matchType === 'exact') return 1;
      if (a.matchType === b.matchType) return b.relevance - a.relevance;
      return b.relevance - a.relevance;
    });

    const exactMatches = exactTrackResult.records.length + exactArtistResult.records.length;
    const similarMatches = similarTrackResult.records.length + similarArtistResult.records.length;

    res.json({
      success: true,
      query,
      totalResults: allResults.length,
      results: allResults.slice(0, 20), // Limiter à 20 résultats maximum
      searchMeta: {
        exactMatches,
        similarMatches,
        recommendations: 0
      }
    });
  } catch (error) {
    console.error('Smart search error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// DEBUG ENDPOINT - Check existing data
// ============================================
router.get('/debug/data', async (req, res) => {
  const session = req.app.locals.driver.session();

  try {
    // Count all nodes by type
    const artistCount = await session.run('MATCH (a:Artist) RETURN COUNT(a) as count');
    const trackCount = await session.run('MATCH (t:Track) RETURN COUNT(t) as count');
    const genreCount = await session.run('MATCH (g:Genre) RETURN COUNT(g) as count');

    // Get sample data
    const sampleArtists = await session.run('MATCH (a:Artist) RETURN a.name LIMIT 5');
    const sampleTracks = await session.run('MATCH (t:Track) RETURN t.name LIMIT 5');
    const sampleGenres = await session.run('MATCH (g:Genre) RETURN g.name LIMIT 5');

    res.json({
      counts: {
        artists: artistCount.records[0]?.get('count')?.toNumber() || 0,
        tracks: trackCount.records[0]?.get('count')?.toNumber() || 0,
        genres: genreCount.records[0]?.get('count')?.toNumber() || 0
      },
      sampleData: {
        artists: sampleArtists.records.map(r => r.get('a.name')),
        tracks: sampleTracks.records.map(r => r.get('t.name')),
        genres: sampleGenres.records.map(r => r.get('g.name'))
      }
    });
  } catch (error) {
    console.error('Debug endpoint error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

// ============================================
// DEBUG ENDPOINT - Check existing data
// ============================================
router.get('/debug/data', async (req, res) => {
  const session = req.app.locals.driver.session();

  try {
    // Count all nodes by type
    const artistCount = await session.run('MATCH (a:Artist) RETURN COUNT(a) as count');
    const trackCount = await session.run('MATCH (t:Track) RETURN COUNT(t) as count');
    const genreCount = await session.run('MATCH (g:Genre) RETURN COUNT(g) as count');

    // Get sample data
    const sampleArtists = await session.run('MATCH (a:Artist) RETURN a.name LIMIT 5');
    const sampleTracks = await session.run('MATCH (t:Track) RETURN t.name LIMIT 5');
    const sampleGenres = await session.run('MATCH (g:Genre) RETURN g.name LIMIT 5');

    res.json({
      counts: {
        artists: artistCount.records[0]?.get('count')?.toNumber() || 0,
        tracks: trackCount.records[0]?.get('count')?.toNumber() || 0,
        genres: genreCount.records[0]?.get('count')?.toNumber() || 0
      },
      sampleData: {
        artists: sampleArtists.records.map(r => r.get('a.name')),
        tracks: sampleTracks.records.map(r => r.get('t.name')),
        genres: sampleGenres.records.map(r => r.get('g.name'))
      }
    });
  } catch (error) {
    console.error('Debug endpoint error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
});

module.exports = router;