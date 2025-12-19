const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

// GET - Listar tribos
router.get('/', authenticate, async (req, res) => {
  try {
    const { active } = req.query;
    
    console.log('🔍 GET /api/tribes - Parâmetros:', { active });
    
    // Buscar todas as tribos (sem filtro active no Firestore)
    const snapshot = await db.collection('tribes').get();
    const allTribes = [];
    
    // Para cada tribo, buscar estatísticas de GCs e membros
    for (const doc of snapshot.docs) {
      const tribeData = doc.data();
      const tribe = { 
        id: doc.id, 
        ...tribeData,
        // Garantir que active existe (padrão: true)
        active: tribeData.active !== undefined ? tribeData.active : true
      };
      
      // Buscar GCs APENAS desta tribo
      const gcsSnapshot = await db.collection('gcs')
        .where('tribe_id', '==', doc.id)
        .get();
      
      // Buscar membros APENAS desta tribo
      const membersSnapshot = await db.collection('members')
        .where('tribe_id', '==', doc.id)
        .get();
      
      tribe.totalGCs = gcsSnapshot.size;
      tribe.totalMembers = membersSnapshot.size;
      
      // Lista de GCs da tribo com detalhes
      tribe.gcs = [];
      gcsSnapshot.forEach(gcDoc => {
        tribe.gcs.push({ id: gcDoc.id, ...gcDoc.data() });
      });
      
      // Buscar líder se tiver leader_id
      if (tribe.leader_id) {
        try {
          const leaderDoc = await db.collection('users').doc(tribe.leader_id).get();
          if (leaderDoc.exists) {
            const leaderData = leaderDoc.data();
            tribe.leaderName = leaderData.name || leaderData.nome || 'Sem nome';
            tribe.leaderEmail = leaderData.email || '';
            tribe.leader = {
              id: leaderDoc.id,
              name: leaderData.name || leaderData.nome || 'Sem nome',
              email: leaderData.email || ''
            };
          }
        } catch (e) {
          console.warn('⚠️ Erro ao buscar líder da tribo:', tribe.id);
          tribe.leaderName = tribe.leaderName || 'Sem supervisor'; // Usar nome manual se existir
        }
      } else {
        // Se não tem leader_id, usar nome manual
        tribe.leaderName = tribe.leaderName || 'Sem supervisor';
      }
      
      allTribes.push(tribe);
    }
    
    // Filtrar por active no código (se fornecido e não vazio)
    let tribes = allTribes;
    if (active !== undefined && active !== '' && active !== null) {
      const activeValue = active === 'true';
      tribes = allTribes.filter(tribe => tribe.active === activeValue);
      console.log(`🔍 Tribos filtradas por active=${activeValue}: ${tribes.length}`);
    }
    
    console.log('✅ Retornando', tribes.length, 'tribos com estatísticas completas');
    
    res.json({ tribes, total: tribes.length });
  } catch (error) {
    console.error('❌ Erro ao buscar tribos:', error);
    res.status(500).json({ error: 'Erro ao buscar tribos', message: error.message });
  }
});

// POST - Criar tribo
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, leader_id, leaderName, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Nome da tribo é obrigatório' });
    }
    
    const tribe = {
      name,
      leader_id: leader_id || null,
      leaderName: leaderName || null, // Nome manual do supervisor
      description: description || '',
      active: true,
      created_at: new Date().toISOString(),
      created_by: req.user.uid
    };
    
    console.log('📝 Criando tribo:', tribe);
    
    const docRef = await db.collection('tribes').add(tribe);
    
    console.log('✅ Tribo criada com ID:', docRef.id);
    
    res.status(201).json({ 
      success: true,
      message: 'Tribo criada com sucesso',
      tribeId: docRef.id,
      tribe: { id: docRef.id, ...tribe }
    });
  } catch (error) {
    console.error('❌ Erro ao criar tribo:', error);
    res.status(500).json({ error: 'Erro ao criar tribo', message: error.message });
  }
});

// GET - Buscar tribo por ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const doc = await db.collection('tribes').doc(req.params.id).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Tribo não encontrada' });
    }
    
    const tribe = { id: doc.id, ...doc.data() };
    
    // Buscar informações adicionais
    const gcsSnapshot = await db.collection('gcs').where('tribe_id', '==', req.params.id).get();
    const membersSnapshot = await db.collection('members').where('tribe_id', '==', req.params.id).get();
    
    tribe.totalGCs = gcsSnapshot.size;
    tribe.totalMembers = membersSnapshot.size;
    
    res.json({ tribe });
  } catch (error) {
    console.error('❌ Erro ao buscar tribo:', error);
    res.status(500).json({ error: 'Erro ao buscar tribo', message: error.message });
  }
});

// GET - Buscar GCs de uma tribo
router.get('/:id/gcs', authenticate, async (req, res) => {
  try {
    const snapshot = await db.collection('gcs').where('tribe_id', '==', req.params.id).get();
    const gcs = [];
    snapshot.forEach(doc => gcs.push({ id: doc.id, ...doc.data() }));
    
    res.json({ gcs, total: gcs.length });
  } catch (error) {
    console.error('❌ Erro ao buscar GCs da tribo:', error);
    res.status(500).json({ error: 'Erro ao buscar GCs', message: error.message });
  }
});

// GET - Buscar membros de uma tribo
router.get('/:id/members', authenticate, async (req, res) => {
  try {
    const snapshot = await db.collection('members').where('tribe_id', '==', req.params.id).get();
    const members = [];
    snapshot.forEach(doc => members.push({ id: doc.id, ...doc.data() }));
    
    res.json({ members, total: members.length });
  } catch (error) {
    console.error('❌ Erro ao buscar membros da tribo:', error);
    res.status(500).json({ error: 'Erro ao buscar membros', message: error.message });
  }
});

// PUT - Atualizar tribo
router.put('/:id', authenticate, async (req, res) => {
  try {
    const updates = req.body;
    updates.updated_at = new Date().toISOString();
    
    // Remover campos que não devem ser atualizados
    delete updates.id;
    delete updates.created_at;
    
    await db.collection('tribes').doc(req.params.id).update(updates);
    
    console.log('✅ Tribo atualizada:', req.params.id);
    
    res.json({ 
      success: true,
      message: 'Tribo atualizada com sucesso' 
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar tribo:', error);
    res.status(500).json({ error: 'Erro ao atualizar tribo', message: error.message });
  }
});

// DELETE - Deletar tribo
router.delete('/:id', authenticate, async (req, res) => {
  try {
    // Verificar se há GCs vinculados
    const gcsSnapshot = await db.collection('gcs').where('tribe_id', '==', req.params.id).get();
    
    if (!gcsSnapshot.empty) {
      return res.status(400).json({ 
        error: 'Não é possível deletar tribo com GCs vinculados',
        message: `Esta tribo tem ${gcsSnapshot.size} GC(s) vinculado(s). Remova-os primeiro.`
      });
    }
    
    await db.collection('tribes').doc(req.params.id).delete();
    
    console.log('✅ Tribo deletada:', req.params.id);
    
    res.json({ 
      success: true,
      message: 'Tribo deletada com sucesso' 
    });
  } catch (error) {
    console.error('❌ Erro ao deletar tribo:', error);
    res.status(500).json({ error: 'Erro ao deletar tribo', message: error.message });
  }
});

module.exports = router;
