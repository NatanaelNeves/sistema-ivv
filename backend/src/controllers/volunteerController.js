const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const FieldValue = admin.firestore.FieldValue;
const { auditLog } = 

// ========================================
// MINISTÉRIOS
// ========================================

// Listar ministérios
exports.listMinistries = async (req, res) => {
  try {
    const snapshot = await db.collection('ministries').orderBy('nome').get();
    
    const ministries = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({ ministries, total: ministries.length });
  } catch (error) {
    console.error('❌ Erro ao listar ministérios:', error);
    res.status(500).json({ error: error.message });
  }
};

// Criar ministério
exports.createMinistry = async (req, res) => {
  try {
    const { nome, descricao, responsavelUid } = req.body;
    const userRole = req.user.role;

    // Apenas coordenador pode criar ministérios
    if (userRole !== 'coordenador' && userRole !== 'coordenador_ivv' && userRole !== 'ivv_admin') {
      return res.status(403).json({ error: 'Apenas coordenadores podem criar ministérios' });
    }

    if (!nome) {
      return res.status(400).json({ error: 'Nome é obrigatório' });
    }

    const ministryData = {
      nome,
      descricao: descricao || '',
      responsavelUid: responsavelUid || null,
      ativo: true,
      criadoEm: FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp()
    };

    const ministryRef = await db.collection('ministries').add(ministryData);

    await auditLog('create', 'ministry', ministryRef.id, null, ministryData, req);

    res.status(201).json({
      message: 'Ministério criado com sucesso',
      ministryId: ministryRef.id
    });
  } catch (error) {
    console.error('❌ Erro ao criar ministério:', error);
    res.status(500).json({ error: error.message });
  }
};

// Atualizar ministério
exports.updateMinistry = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userRole = req.user.role;

    if (userRole !== 'coordenador' && userRole !== 'coordenador_ivv' && userRole !== 'ivv_admin') {
      return res.status(403).json({ error: 'Sem permissão' });
    }

    updates.atualizadoEm = FieldValue.serverTimestamp();
    await db.collection('ministries').doc(id).update(updates);

    res.json({ message: 'Ministério atualizado com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao atualizar ministério:', error);
    res.status(500).json({ error: error.message });
  }
};

// ========================================
// VOLUNTÁRIOS
// ========================================

// Listar voluntários
exports.listVolunteers = async (req, res) => {
  try {
    const { ministryId, ativo } = req.query;
    
    let query = db.collection('volunteers');
    
    if (ministryId) {
      query = query.where('ministries', 'array-contains', ministryId);
    }
    
    if (ativo !== undefined) {
      query = query.where('ativo', '==', ativo === 'true');
    }

    const snapshot = await query.get();
    
    const volunteers = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({ volunteers, total: volunteers.length });
  } catch (error) {
    console.error('❌ Erro ao listar voluntários:', error);
    res.status(500).json({ error: error.message });
  }
};

// Criar voluntário
exports.createVolunteer = async (req, res) => {
  try {
    const { memberId, nome, contato, ministries, disponibilidade } = req.body;
    const userRole = req.user.role;

    // Coordenador e líderes de tribo podem criar
    if (!['coordenador', 'coordenador_ivv', 'ivv_admin', 'lider_tribo', 'tribe_leader', 'supervisor'].includes(userRole)) {
      return res.status(403).json({ error: 'Sem permissão para cadastrar voluntários' });
    }

    if (!nome || !contato) {
      return res.status(400).json({ error: 'Nome e contato são obrigatórios' });
    }

    const volunteerData = {
      memberId: memberId || null,
      nome,
      contato,
      ministries: ministries || [],
      disponibilidade: disponibilidade || [],
      ativo: true,
      criadoPor: req.user.uid,
      criadoEm: FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp()
    };

    const volunteerRef = await db.collection('volunteers').add(volunteerData);

    await auditLog('create', 'volunteer', volunteerRef.id, null, volunteerData, req);

    res.status(201).json({
      message: 'Voluntário cadastrado com sucesso',
      volunteerId: volunteerRef.id
    });
  } catch (error) {
    console.error('❌ Erro ao criar voluntário:', error);
    res.status(500).json({ error: error.message });
  }
};

// Atualizar voluntário
exports.updateVolunteer = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    updates.atualizadoEm = FieldValue.serverTimestamp();
    await db.collection('volunteers').doc(id).update(updates);

    res.json({ message: 'Voluntário atualizado com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao atualizar voluntário:', error);
    res.status(500).json({ error: error.message });
  }
};

// ========================================
// ESCALAS
// ========================================

// Listar escalas
exports.listRosters = async (req, res) => {
  try {
    const { ministryId, month } = req.query;
    
    let query = db.collection('rosters').orderBy('data', 'desc');
    
    if (ministryId) {
      query = query.where('ministryId', '==', ministryId);
    }

    if (month) {
      const [year, monthNum] = month.split('-');
      const startDate = new Date(year, monthNum - 1, 1);
      const endDate = new Date(year, monthNum, 0);
      
      query = query.where('data', '>=', startDate.toISOString())
                   .where('data', '<=', endDate.toISOString());
    }

    const snapshot = await query.limit(100).get();
    
    const rosters = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({ rosters, total: rosters.length });
  } catch (error) {
    console.error('❌ Erro ao listar escalas:', error);
    res.status(500).json({ error: error.message });
  }
};

// Criar escala
exports.createRoster = async (req, res) => {
  try {
    const { ministryId, data, horario, local, volunteerIds, observacoes } = req.body;
    const userRole = req.user.role;

    if (!['coordenador', 'coordenador_ivv', 'ivv_admin', 'lider_tribo', 'tribe_leader', 'supervisor'].includes(userRole)) {
      return res.status(403).json({ error: 'Sem permissão para criar escalas' });
    }

    if (!ministryId || !data || !horario || !volunteerIds || volunteerIds.length === 0) {
      return res.status(400).json({ error: 'Ministério, data, horário e voluntários são obrigatórios' });
    }

    const rosterData = {
      ministryId,
      data,
      horario,
      local: local || '',
      volunteerIds,
      confirmacoes: volunteerIds.map(id => ({ volunteerId: id, confirmado: false })),
      observacoes: observacoes || '',
      criadoPor: req.user.uid,
      criadoEm: FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp()
    };

    const rosterRef = await db.collection('rosters').add(rosterData);

    await auditLog('create', 'roster', rosterRef.id, null, rosterData, req);

    res.status(201).json({
      message: 'Escala criada com sucesso',
      rosterId: rosterRef.id
    });
  } catch (error) {
    console.error('❌ Erro ao criar escala:', error);
    res.status(500).json({ error: error.message });
  }
};

// Confirmar presença na escala
exports.confirmRoster = async (req, res) => {
  try {
    const { id } = req.params;
    const { volunteerId, confirmado } = req.body;

    const rosterDoc = await db.collection('rosters').doc(id).get();
    if (!rosterDoc.exists) {
      return res.status(404).json({ error: 'Escala não encontrada' });
    }

    const rosterData = rosterDoc.data();
    const confirmacoes = rosterData.confirmacoes || [];

    const index = confirmacoes.findIndex(c => c.volunteerId === volunteerId);
    if (index !== -1) {
      confirmacoes[index].confirmado = confirmado;
      confirmacoes[index].confirmedAt = new Date().toISOString();
    }

    await db.collection('rosters').doc(id).update({
      confirmacoes,
      atualizadoEm: FieldValue.serverTimestamp()
    });

    res.json({ message: 'Confirmação atualizada com sucesso' });
  } catch (error) {
    console.error('❌ Erro ao confirmar escala:', error);
    res.status(500).json({ error: error.message });
  }
};

// Deletar escala
exports.deleteRoster = async (req, res) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;

    // Apenas coordenador pode deletar
    if (!['coordenador', 'coordenador_ivv', 'ivv_admin'].includes(userRole)) {
      return res.status(403).json({ error: 'Apenas coordenadores podem excluir escalas' });
    }

    const rosterDoc = await db.collection('rosters').doc(id).get();
    if (!rosterDoc.exists) {
      return res.status(404).json({ error: 'Escala não encontrada' });
    }

    const rosterData = rosterDoc.data();
    
    await db.collection('rosters').doc(id).delete();
    
    await auditLog('delete', 'roster', id, rosterData, null, req);

    console.log('✅ Escala excluída:', id);

    res.json({ message: 'Escala excluída com sucesso' });

  } catch (error) {
    console.error('❌ Erro ao deletar escala:', error);
    res.status(500).json({ error: error.message });
  }
};

// Estatísticas de voluntariado
exports.getVolunteerStats = async (req, res) => {
  try {
    const volunteersSnapshot = await db.collection('volunteers').get();
    const ministriesSnapshot = await db.collection('ministries').get();
    const rostersSnapshot = await db.collection('rosters').get();

    const stats = {
      totalVolunteers: volunteersSnapshot.size,
      activeVolunteers: volunteersSnapshot.docs.filter(doc => doc.data().ativo).length,
      totalMinistries: ministriesSnapshot.size,
      totalRosters: rostersSnapshot.size,
      byMinistry: {}
    };

    // Voluntários por ministério
    ministriesSnapshot.forEach(doc => {
      const ministryId = doc.id;
      const ministryName = doc.data().nome;
      const count = volunteersSnapshot.docs.filter(vDoc => 
        vDoc.data().ministries?.includes(ministryId)
      ).length;
      
      stats.byMinistry[ministryName] = count;
    });

    res.json({ stats });
  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: error.message });
  }
};