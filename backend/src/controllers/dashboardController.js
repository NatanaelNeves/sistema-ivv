const { db } = require('../config/firebase');

// Dashboard Principal - KPIs
exports.getKPIs = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    console.log('📊 Buscando KPIs - Role:', userRole);

    const kpis = {
      membros: { total: 0, ativos: 0, inativos: 0, novos30d: 0 },
      gcs: { total: 0, ativos: 0 },
      visitantes: { total: 0, novos: 0, convertidos: 0, taxaConversao: 0 },
      frequencia: { mediaGeral: 0, ultimaSemana: 0 },
      ivv: { totalMes: 0, pendentes: 0 }
    };

    // MEMBROS
    let membersQuery = db.collection('members');
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      membersQuery = membersQuery.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      membersQuery = membersQuery.where('triboId', '==', userTribeId);
    }

    const membersSnapshot = await membersQuery.get();
    const members = membersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    kpis.membros.total = members.length;
    kpis.membros.ativos = members.filter(m => m.status === 'ativo').length;
    kpis.membros.inativos = members.filter(m => m.status === 'inativo').length;

    // Novos nos últimos 30 dias
    const date30DaysAgo = new Date();
    date30DaysAgo.setDate(date30DaysAgo.getDate() - 30);
    kpis.membros.novos30d = members.filter(m => {
      const createdAt = m.criadoEm?.toDate ? m.criadoEm.toDate() : new Date(m.criadoEm);
      return createdAt >= date30DaysAgo;
    }).length;

    // GCS
    let gcsQuery = db.collection('gcs');
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      gcsQuery = gcsQuery.where('id', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      gcsQuery = gcsQuery.where('tribe_id', '==', userTribeId);
    }

    const gcsSnapshot = await gcsQuery.get();
    kpis.gcs.total = gcsSnapshot.size;
    kpis.gcs.ativos = gcsSnapshot.docs.filter(doc => doc.data().status !== 'inativo').length;

    // VISITANTES
    let visitorsQuery = db.collection('visitors');
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      visitorsQuery = visitorsQuery.where('gcVisitadoId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      visitorsQuery = visitorsQuery.where('triboId', '==', userTribeId);
    }

    const visitorsSnapshot = await visitorsQuery.get();
    const visitors = visitorsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    kpis.visitantes.total = visitors.length;
    kpis.visitantes.novos = visitors.filter(v => v.status === 'novo').length;
    kpis.visitantes.convertidos = visitors.filter(v => v.status === 'membro').length;
    kpis.visitantes.taxaConversao = visitors.length > 0 
      ? ((kpis.visitantes.convertidos / visitors.length) * 100).toFixed(1)
      : 0;

    // FREQUÊNCIA (últimos 7 dias)
    const date7DaysAgo = new Date();
    date7DaysAgo.setDate(date7DaysAgo.getDate() - 7);

    let eventsQuery = db.collection('events')
      .where('data', '>=', date7DaysAgo.toISOString());
    
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      eventsQuery = eventsQuery.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      eventsQuery = eventsQuery.where('triboId', '==', userTribeId);
    }

    const eventsSnapshot = await eventsQuery.get();
    let totalPresencas = 0;
    let totalEventos = 0;

    for (const eventDoc of eventsSnapshot.docs) {
      const attendanceSnapshot = await db.collection('attendance')
        .where('eventId', '==', eventDoc.id)
        .get();
      
      attendanceSnapshot.forEach(attDoc => {
        const presentes = attDoc.data().presentMemberIds || [];
        totalPresencas += presentes.length;
        totalEventos++;
      });
    }

    kpis.frequencia.ultimaSemana = totalEventos > 0 
      ? Math.round(totalPresencas / totalEventos)
      : 0;

    // IVV do mês atual
    const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM
    
    let ivvQuery = db.collection('ivvReports')
      .where('mes', '==', currentMonth);
    
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      ivvQuery = ivvQuery.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      ivvQuery = ivvQuery.where('tribeId', '==', userTribeId);
    }

    const ivvSnapshot = await ivvQuery.get();
    ivvSnapshot.forEach(doc => {
      const data = doc.data();
      kpis.ivv.totalMes += parseFloat(data.valorTotal || 0);
      if (data.status === 'pendente') kpis.ivv.pendentes++;
    });

    console.log('✅ KPIs calculados:', kpis);

    res.json({ kpis });

  } catch (error) {
    console.error('❌ Erro ao buscar KPIs:', error);
    res.status(500).json({ error: error.message });
  }
};

// Gráfico de crescimento de membros (últimos 6 meses)
exports.getMembersGrowth = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    let membersQuery = db.collection('members');
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      membersQuery = membersQuery.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      membersQuery = membersQuery.where('triboId', '==', userTribeId);
    }

    const snapshot = await membersQuery.get();
    const members = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Agrupar por mês
    const monthlyData = {};
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = date.toISOString().substring(0, 7); // YYYY-MM
      monthlyData[key] = 0;
    }

    members.forEach(member => {
      const createdAt = member.criadoEm?.toDate ? member.criadoEm.toDate() : new Date(member.criadoEm);
      const monthKey = createdAt.toISOString().substring(0, 7);
      if (monthlyData[monthKey] !== undefined) {
        monthlyData[monthKey]++;
      }
    });

    const labels = Object.keys(monthlyData);
    const data = Object.values(monthlyData);

    res.json({ labels, data });

  } catch (error) {
    console.error('❌ Erro ao buscar crescimento:', error);
    res.status(500).json({ error: error.message });
  }
};

// Frequência por tipo de evento (últimos 30 dias)
exports.getFrequencyByType = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    const date30DaysAgo = new Date();
    date30DaysAgo.setDate(date30DaysAgo.getDate() - 30);

    let eventsQuery = db.collection('events')
      .where('data', '>=', date30DaysAgo.toISOString());
    
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      eventsQuery = eventsQuery.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      eventsQuery = eventsQuery.where('triboId', '==', userTribeId);
    }

    const snapshot = await eventsQuery.get();
    
    const stats = {
      gc: { eventos: 0, presencas: 0 },
      a13: { eventos: 0, presencas: 0 },
      domingo: { eventos: 0, presencas: 0 }
    };

    for (const eventDoc of snapshot.docs) {
      const eventData = eventDoc.data();
      const tipo = eventData.tipo || 'gc';

      const attendanceSnapshot = await db.collection('attendance')
        .where('eventId', '==', eventDoc.id)
        .get();

      if (stats[tipo]) {
        stats[tipo].eventos++;
        attendanceSnapshot.forEach(attDoc => {
          const presentes = attDoc.data().presentMemberIds || [];
          stats[tipo].presencas += presentes.length;
        });
      }
    }

    res.json({ stats });

  } catch (error) {
    console.error('❌ Erro ao buscar frequência:', error);
    res.status(500).json({ error: error.message });
  }
};