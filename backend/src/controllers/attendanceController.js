const { db, admin } = require('../config/firebase');
const FieldValue = admin.firestore.FieldValue;

/**
 * CRUD DE FREQUÊNCIA
 * Gerencia presença em GCs, Cultos A13 e Domingo
 */

// Criar/Marcar presença
exports.createAttendance = async (req, res) => {
  try {
    const { tipo, gcId, tribeId, data, presentMemberIds, visitorCount, notas } = req.body;

    // Validações
    if (!tipo || !['gc', 'a13', 'domingo'].includes(tipo)) {
      return res.status(400).json({ error: 'Tipo inválido. Use: gc, a13 ou domingo' });
    }

    if (tipo === 'gc' && !gcId) {
      return res.status(400).json({ error: 'GC é obrigatório para tipo gc' });
    }

    if (!presentMemberIds || !Array.isArray(presentMemberIds)) {
      return res.status(400).json({ error: 'Lista de membros presentes é obrigatória' });
    }

    // Verificar permissão
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (tipo === 'gc' && gcId !== userGcId) {
        return res.status(403).json({ error: 'Sem permissão para marcar presença neste GC' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      if (tribeId && tribeId !== userTribeId) {
        return res.status(403).json({ error: 'Sem permissão para esta tribo' });
      }
    }

    // Criar registro de presença
    const attendanceData = {
      tipo,
      gcId: gcId || null,
      tribeId: tribeId || null,
      data: data || FieldValue.serverTimestamp(),
      presentMemberIds,
      visitorCount: visitorCount || 0,
      notas: notas || '',
      createdBy: req.user.uid,
      createdAt: FieldValue.serverTimestamp()
    };

    const attendanceRef = await db.collection('attendance').add(attendanceData);

    // Atualizar contador de presenças dos membros
    const batch = db.batch();
    for (const memberId of presentMemberIds) {
      const memberRef = db.collection('members').doc(memberId);
      
      if (tipo === 'gc') {
        batch.update(memberRef, {
          'presencas.totalGCs': FieldValue.increment(1)
        });
      } else if (tipo === 'a13') {
        batch.update(memberRef, {
          'presencas.totalCultosA13': FieldValue.increment(1)
        });
      } else if (tipo === 'domingo') {
        batch.update(memberRef, {
          'presencas.totalCultosDomingo': FieldValue.increment(1)
        });
      }
    }

    await batch.commit();

    // Log de auditoria
    await db.collection('attendanceLogs').add({
      attendanceId: attendanceRef.id,
      action: 'create',
      data: attendanceData,
      performedBy: req.user.uid,
      performedAt: FieldValue.serverTimestamp()
    });

    res.status(201).json({
      message: 'Presença marcada com sucesso',
      attendanceId: attendanceRef.id,
      totalPresentes: presentMemberIds.length
    });

  } catch (error) {
    console.error('Erro ao marcar presença:', error);
    res.status(500).json({ error: error.message });
  }
};

// Listar presenças
exports.listAttendances = async (req, res) => {
  try {
    const { tipo, gcId, tribeId, mes } = req.query;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    let query = db.collection('attendance');

    // Aplicar filtros baseados em permissões
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      query = query.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      query = query.where('tribeId', '==', userTribeId);
    } else {
      // Coordenador pode filtrar
      if (gcId) query = query.where('gcId', '==', gcId);
      if (tribeId) query = query.where('tribeId', '==', tribeId);
    }

    if (tipo) query = query.where('tipo', '==', tipo);

    const snapshot = await query.orderBy('createdAt', 'desc').limit(100).get();
    
    const attendances = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({ attendances, total: attendances.length });

  } catch (error) {
    console.error('Erro ao listar presenças:', error);
    res.status(500).json({ error: error.message });
  }
};

// Buscar presença por ID
exports.getAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('attendance').doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({ error: 'Presença não encontrada' });
    }

    res.json({ attendance: { id: doc.id, ...doc.data() } });

  } catch (error) {
    console.error('Erro ao buscar presença:', error);
    res.status(500).json({ error: error.message });
  }
};

// Estatísticas de presença
exports.getAttendanceStats = async (req, res) => {
  try {
    const { gcId, tribeId, mes } = req.query;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    let query = db.collection('attendance');

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      query = query.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      query = query.where('tribeId', '==', userTribeId);
    } else {
      if (gcId) query = query.where('gcId', '==', gcId);
      if (tribeId) query = query.where('tribeId', '==', tribeId);
    }

    const snapshot = await query.get();
    const attendances = snapshot.docs.map(doc => doc.data());

    const stats = {
      totalEventos: attendances.length,
      totalGCs: attendances.filter(a => a.tipo === 'gc').length,
      totalA13: attendances.filter(a => a.tipo === 'a13').length,
      totalDomingo: attendances.filter(a => a.tipo === 'domingo').length,
      totalPresencas: attendances.reduce((sum, a) => sum + (a.presentMemberIds?.length || 0), 0),
      totalVisitantes: attendances.reduce((sum, a) => sum + (a.visitorCount || 0), 0),
      mediaPresencas: attendances.length > 0 
        ? Math.round(attendances.reduce((sum, a) => sum + (a.presentMemberIds?.length || 0), 0) / attendances.length)
        : 0
    };

    res.json({ stats });

  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: error.message });
  }
};

// Excluir presença
exports.deleteAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('attendance').doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({ error: 'Presença não encontrada' });
    }

    const data = doc.data();

    // Verificar permissão
    if (req.user.uid !== data.createdBy && req.user.role !== 'coordenador' && req.user.role !== 'coordenador_ivv' && req.user.role !== 'ivv_admin') {
      return res.status(403).json({ error: 'Sem permissão para excluir esta presença' });
    }

    await db.collection('attendance').doc(id).delete();

    res.json({ message: 'Presença excluída com sucesso' });

  } catch (error) {
    console.error('Erro ao excluir presença:', error);
    res.status(500).json({ error: error.message });
  }
};
