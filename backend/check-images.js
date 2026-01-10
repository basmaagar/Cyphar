// Script pour vérifier si les tracks ont des images dans la base Neo4j
const neo4j = require('neo4j-driver');

// Configuration
const driver = neo4j.driver(
  process.env.NEO4J_URI || 'neo4j://localhost:7687',
  neo4j.auth.basic(process.env.NEO4J_USER || 'neo4j', process.env.NEO4J_PASSWORD || 'password')
);

async function checkTrackImages() {
  const session = driver.session();
  
  try {
    console.log('🔍 Vérification des tracks avec images...');
    
    // Vérifier les propriétés disponibles sur les tracks
    const result = await session.run(`
      MATCH (t:Track)
      RETURN t.id as id, 
             t.title as title,
             t.imageUrl as imageUrl,
             t.image as image,
             t.album as album,
             keys(t) as allProperties
      LIMIT 5
    `);
    
    console.log('\n📊 Analyse des tracks:');
    result.records.forEach((record, i) => {
      console.log(`\nTrack ${i + 1}:`);
      console.log(`  ID: ${record.get('id')}`);
      console.log(`  Title: ${record.get('title')}`);
      console.log(`  ImageUrl: ${record.get('imageUrl')}`);
      console.log(`  Image: ${record.get('image')}`);
      console.log(`  Album: ${record.get('album')}`);
      console.log(`  Properties: ${record.get('allProperties').join(', ')}`);
    });
    
    // Compter les tracks avec et sans images
    const stats = await session.run(`
      MATCH (t:Track)
      RETURN 
        COUNT(t) as total,
        COUNT(CASE WHEN t.imageUrl IS NOT NULL THEN 1 END) as withImageUrl,
        COUNT(CASE WHEN t.image IS NOT NULL THEN 1 END) as withImage,
        COUNT(CASE WHEN t.album IS NOT NULL THEN 1 END) as withAlbum
    `);
    
    const stat = stats.records[0];
    console.log('\n📈 Statistiques:');
    console.log(`  Total tracks: ${stat.get('total').toNumber()}`);
    console.log(`  Avec imageUrl: ${stat.get('withImageUrl').toNumber()}`);
    console.log(`  Avec image: ${stat.get('withImage').toNumber()}`);
    console.log(`  Avec album: ${stat.get('withAlbum').toNumber()}`);
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await session.close();
    await driver.close();
  }
}

checkTrackImages();
