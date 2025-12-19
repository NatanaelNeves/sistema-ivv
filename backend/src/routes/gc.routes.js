const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const { authenticate } = require('../middlewares/auth.middleware');

const db = getFirestore();

/**
 * GET /api/gcs
 * Listar todos os GCs (filtrado por permissão)
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const { tribe_id, active } = req.query;
    
    console.log('🔍 GET /api/gcs - Parâmetros:', { tribe_id, active });
    
    let query = db.collection('gcs');
    
    // Filtrar por tribo se fornecido
    if (tribe_id) {
      query = query.where('tribe_id', '==', tribe_id);
    }
    
    // Buscar todos os GCs (sem filtro de active no Firestore)
    const snapshot = await query.get();
    
    const allGcs = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      // Garantir que active existe (padrão: true)
      allGcs.push({ 
        id: doc.id, 
        ...data,
        active: data.active !== undefined ? data.active : true
      });
    });
    
    console.log(`📊 GCs encontrados no Firestore: ${allGcs.length}`);
    
    // Buscar dados adicionais para cada GC (tribe, leader, members)
    for (let gc of allGcs) {
      // Buscar tribo
      if (gc.tribe_id) {
        try {
          const tribeDoc = await db.collection('tribes').doc(gc.tribe_id).get();
          if (tribeDoc.exists) {
            const tribeData = tribeDoc.data();
            gc.tribeName = tribeData.name || 'Sem tribo';
            gc.tribe = {
              id: tribeDoc.id,
              name: tribeData.name || 'Sem tribo'
            };
          }
        } catch (e) {
          console.warn('⚠️ Erro ao buscar tribo do GC:', gc.id);
          gc.tribeName = 'Sem tribo';
        }
      } else {
        gc.tribeName = 'Sem tribo';
      }
      
      // Buscar líder
      if (gc.leader_id) {
        try {
          const leaderDoc = await db.collection('users').doc(gc.leader_id).get();
          if (leaderDoc.exists) {
            const leaderData = leaderDoc.data();
            gc.leaderName = leaderData.name || leaderData.nome || 'Sem nome';
            gc.leaderEmail = leaderData.email || '';
            gc.leader = {
              id: leaderDoc.id,
              name: leaderData.name || leaderData.nome || 'Sem nome',
              email: leaderData.email || ''
            };
          }
        } catch (e) {
          console.warn('⚠️ Erro ao buscar líder do GC:', gc.id);
          gc.leaderName = gc.leaderName || 'Sem líder'; // Usar nome manual se existir
        }
      } else {
        // Se não tem leader_id, usar nome manual
        gc.leaderName = gc.leaderName || 'Sem líder';
      }
      
      // Contar membros
      try {
        const membersSnapshot = await db.collection('members')
          .where('gc_id', '==', gc.id)
          .get();
        gc.totalMembers = membersSnapshot.size;
      } catch (e) {
        gc.totalMembers = 0;
      }
    }
    
    console.log(`📊 GCs enriquecidos com dados adicionais: ${allGcs.length}`);
    
    // Aplicar filtro de active no código JavaScript
    let gcs = allGcs;
    if (active !== undefined && active !== '' && active !== null) {
      const activeValue = active === 'true';
      gcs = allGcs.filter(gc => gc.active === activeValue);
      console.log(`🔍 Filtrados por active=${activeValue}: ${gcs.length}`);
    }
    
    console.log(`✅ Retornando ${gcs.length} GCs`);
    
    res.json({ gcs, total: gcs.length });
  } catch (error) {
    console.error('❌ Erro ao buscar GCs:', error);
    res.status(500).json({ error: 'Erro ao buscar GCs', message: error.message });
  }
});

/**
 * GET /api/gcs/:id
 * Obter detalhes de um GC
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const doc = await db.collection('gcs').doc(req.params.id).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'GC não encontrado' });
    }
    
    const gc = { id: doc.id, ...doc.data() };
    
    // Buscar informações adicionais
    const membersSnapshot = await db.collection('members').where('gc_id', '==', req.params.id).get();
    gc.totalMembers = membersSnapshot.size;
    
    res.json({ gc });
  } catch (error) {
    console.error('❌ Erro ao buscar GC:', error);
    res.status(500).json({ error: 'Erro ao buscar GC', message: error.message });
  }
});

/**
 * POST /api/gcs
 * Criar novo GC (apenas tribe_leader e ivv_admin)
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, tribe_id, leader_id, address, day, time, description } = req.body;
    
    // Validar campos obrigatórios
    if (!name) {
      return res.status(400).json({ error: 'Nome do GC é obrigatório' });
    }
    
    if (!tribe_id) {
      return res.status(400).json({ error: 'Tribo é obrigatória' });
    }
    
    // Verificar se a tribo existe
    const tribeDoc = await db.collection('tribes').doc(tribe_id).get();
    if (!tribeDoc.exists) {
      return res.status(404).json({ error: 'Tribo não encontrada' });
    }
    
    const gc = {
      name,
      tribe_id,
      leader_id: leader_id || null,
      address: address || '',
      day: day || '',
      time: time || '',
      description: description || '',
      active: true,
      created_at: new Date().toISOString(),
      created_by: req.user.uid
    };
    
    console.log('📝 Criando GC:', gc);
    
    const docRef = await db.collection('gcs').add(gc);
    
    console.log('✅ GC criado com ID:', docRef.id);
    
    res.status(201).json({ 
      success: true,
      message: 'GC criado com sucesso',
      gcId: docRef.id,
      gc: { id: docRef.id, ...gc }
    });
  } catch (error) {
    console.error('❌ Erro ao criar GC:', error);
    res.status(500).json({ error: 'Erro ao criar GC', message: error.message });
  }
});

/**
 * PUT /api/gcs/:id
 * Atualizar GC
 */
router.put('/:id', authenticate, async (req, res) => {
  try {
    const updates = req.body;
    updates.updated_at = new Date().toISOString();
    
    delete updates.id;
    delete updates.created_at;
    
    await db.collection('gcs').doc(req.params.id).update(updates);
    
    console.log('✅ GC atualizado:', req.params.id);
    
    res.json({ 
      success: true,
      message: 'GC atualizado com sucesso' 
    });
  } catch (error) {
    console.error('❌ Erro ao atualizar GC:', error);
    res.status(500).json({ error: 'Erro ao atualizar GC', message: error.message });
  }
});

/**
 * DELETE /api/gcs/:id
 * Deletar GC
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    // Verificar se há membros vinculados
    const membersSnapshot = await db.collection('members').where('gc_id', '==', req.params.id).get();
    
    if (!membersSnapshot.empty) {
      return res.status(400).json({ 
        error: 'Não é possível deletar GC com membros vinculados',
        message: `Este GC tem ${membersSnapshot.size} membro(s) vinculado(s). Remova-os primeiro.`
      });
    }
    
    await db.collection('gcs').doc(req.params.id).delete();
    
    console.log('✅ GC deletado:', req.params.id);
    
    res.json({ 
      success: true,
      message: 'GC deletado com sucesso' 
    });
  } catch (error) {
    console.error('❌ Erro ao deletar GC:', error);
    res.status(500).json({ error: 'Erro ao deletar GC', message: error.message });
  }
});

// GET - Buscar membros de um GC
router.get('/:id/members', authenticate, async (req, res) => {
  try {
    const snapshot = await db.collection('members').where('gc_id', '==', req.params.id).get();
    const members = [];
    snapshot.forEach(doc => members.push({ id: doc.id, ...doc.data() }));
    
    res.json({ members, total: members.length });
  } catch (error) {
    console.error('❌ Erro ao buscar membros do GC:', error);
    res.status(500).json({ error: 'Erro ao buscar membros', message: error.message });
  }
});

module.exports = router;
