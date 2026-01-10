// Script pour ajouter des URLs d'images Spotify aux tracks
const neo4j = require('neo4j-driver');

// Configuration
const driver = neo4j.driver(
  process.env.NEO4J_URI || 'neo4j://localhost:7687',
  neo4j.auth.basic(process.env.NEO4J_USER || 'neo4j', process.env.NEO4J_PASSWORD || 'password')
);

// Générer une URL d'image Spotify basée sur l'ID du track
function generateSpotifyImageUrl(trackId) {
  // Format des URLs Spotify: https://i.scdn.co/image/ab67616d0000b273{track_id}
  return `https://i.scdn.co/image/ab67616d0000b273${trackId}`;
}

async function addImagesToTracks() {
  const session = driver.session();
  
  try {
    console.log('🖼️ Ajout des URLs d\'images aux tracks...');
    
    // Mettre à jour tous les tracks sans imageUrl
    const result = await session.run(`
      MATCH (t:Track)
      WHERE t.imageUrl IS NULL
      RETURN t.id as id, t.title as title
      LIMIT 100
    `);
    
    console.log(`\n📝 ${result.records.length} tracks à mettre à jour:`);
    
    for (const record of result.records) {
      const trackId = record.get('id');
      const title = record.get('title');
      const imageUrl = generateSpotifyImageUrl(trackId);
      
      await session.run(`
        MATCH (t:Track {id: $trackId})
        SET t.imageUrl = $imageUrl
      `, { trackId, imageUrl });
      
      console.log(`✅ ${title} -> ${imageUrl}`);
    }
    
    console.log('\n🎉 Mise à jour terminée !');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await session.close();
    await driver.close();
  }
}

addImagesToTracks();
