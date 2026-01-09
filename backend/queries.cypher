// ========================================
// PROJET: Music Recommendation System
// ========================================

// 1. REQUÊTE DE CHEMIN (Shortest Path)
// Trouver le lien entre deux artistes via collaborations/genres
MATCH (a1:Artist {name: "Drake"}), (a2:Artist {name: "Travis Scott"})
MATCH path = shortestPath((a1)-[:COLLABORATED_WITH|SAME_GENRE*..5]-(a2))
RETURN path, length(path) as distance;

// 2. REQUÊTE D'AGRÉGATION (Centralité)
// Identifier les genres les plus populaires
MATCH (g:Genre)<-[:HAS_GENRE]-(t:Track)<-[:LIKES]-(u:User)
WITH g, COUNT(DISTINCT u) as userCount, COUNT(t) as trackCount
RETURN g.name, userCount * trackCount as centralityScore
ORDER BY centralityScore DESC
LIMIT 10;

// 3. REQUÊTE FILTRÉE (Expertise)
// Recommandations basées sur des utilisateurs "experts" (>50 likes)
MATCH (expert:User)-[l:LIKES]->(t:Track)
WITH expert, COUNT(l) as likeCount
WHERE likeCount >= 50
MATCH (expert)-[:LIKES]->(rec:Track)-[:HAS_GENRE]->(g:Genre {name: "Hip-Hop"})
RETURN DISTINCT rec.name, COUNT(DISTINCT expert) as expertCount
ORDER BY expertCount DESC
LIMIT 15;

// 4. REQUÊTE DE MODIFICATION (Conditionnelle)
// Créer automatiquement une relation FAN_DE si >= 3 morceaux aimés
MATCH (u:User {spotifyId: "user123"})-[:LIKES]->(t:Track)<-[:PERFORMED]-(a:Artist)
WITH u, a, COUNT(t) as tracksLiked
WHERE tracksLiked >= 3
MERGE (u)-[:FAN_DE {trackCount: tracksLiked}]->(a);

// 5. REQUÊTE COMPLEXE (Filtrage Multi-Critères)
// Trouver les experts par genre avec historique détaillé
MATCH (u:User)-[:LIKES]->(t:Track)-[:HAS_GENRE]->(g:Genre {name: "Rock"})
WITH u, COUNT(DISTINCT t) as expertise
WHERE expertise >= 20
RETURN u.spotifyId, expertise
ORDER BY expertise DESC;