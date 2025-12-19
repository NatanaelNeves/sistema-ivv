// Script de migração para atualizar GCs existentes com nome do líder
async function migrateGCsWithLeaderName() {
  try {
    console.log('Iniciando migração dos GCs...');
    
    const gcsSnapshot = await db.collection('gcs').get();
    
    for (const gcDoc of gcsSnapshot.docs) {
      const gcData = gcDoc.data();
      
      if (gcData.leader_id && (!gcData.leader_name || !gcData.leaderName)) {
        // Buscar dados do usuário líder
        const userDoc = await db.collection('users').doc(gcData.leader_id).get();
        
        if (userDoc.exists) {
          const userData = userDoc.data();
          const leaderName = userData.nome || userData.name || 'Não definido';
          
          // Atualizar GC com nome do líder
          await db.collection('gcs').doc(gcDoc.id).update({
            leader_name: leaderName,
            leaderName: leaderName
          });
          
          console.log(`✅ GC ${gcData.name} atualizado com líder: ${leaderName}`);
        }
      }
    }
    
    console.log('✅ Migração concluída!');
  } catch (error) {
    console.error('❌ Erro na migração:', error);
  }
}

// Execute no console do navegador (após abrir o painel admin):
// migrateGCsWithLeaderName()
