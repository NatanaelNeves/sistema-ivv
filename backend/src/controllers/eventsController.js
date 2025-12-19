const { db, admin } = require('../config/firebase');
const FieldValue = admin.firestore.FieldValue;

/**
 * CRUD DE EVENTOS
 * Gerencia eventos de GC, Culto A13 e Culto Domingo
 */

// Criar evento
exports.createEvent = async (req, res) => {
  console.log('\n🔵 ========== CRIAR EVENTO ==========');
  console.log('🔵 Controller createEvent foi chamado!');
  
  try {
    console.log('📥 Request body recebido:', JSON.stringify(req.body, null, 2));
    
    const { nome, tipo, gcId, data, recorrencia, local, observacoes } = req.body;

    console.log('📋 Recorrência extraída:', recorrencia);

    // Validações
    if (!nome || !tipo || !data) {
      return res.status(400).json({ error: 'Nome, tipo e data são obrigatórios' });
    }

    if (!['gc', 'culto_a13', 'culto_domingo'].includes(tipo)) {
      return res.status(400).json({ error: 'Tipo inválido' });
    }

    if (tipo === 'gc' && !gcId) {
      return res.status(400).json({ error: 'GC é obrigatório para eventos de GC' });
    }

    let triboId = null;
    let gcNome = null;

    // Buscar dados do GC se for evento de GC
    if (gcId) {
      const gcDoc = await db.collection('gcs').doc(gcId).get();
      if (!gcDoc.exists) {
        return res.status(404).json({ error: 'GC não encontrado' });
      }
      const gcData = gcDoc.data();
      triboId = gcData.tribe_id;
      gcNome = gcData.name;
    }

    // Verificar permissão
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (tipo !== 'gc' || gcId !== userGcId) {
        return res.status(403).json({ error: 'Líder de GC só pode criar eventos do próprio GC' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      if (tipo === 'gc' && triboId !== userTribeId) {
        return res.status(403).json({ error: 'Sem permissão para criar evento neste GC' });
      }
    }

    // Criar evento
    const eventData = {
      nome,
      tipo,
      gcId: gcId || null,
      gcNome: gcNome || null,
      triboId: triboId || null,
      data: new Date(data),
      recorrencia: recorrencia || 'nenhuma',
      local: local || '',
      observacoes: observacoes || '',
      status: 'agendado',
      criadoPor: req.user.uid,
      criadoEm: FieldValue.serverTimestamp()
    };

    const eventRef = await db.collection('events').add(eventData);

    console.log(`✅ Evento principal criado: ${eventRef.id}`);
    console.log(`🔍 Verificando recorrência: "${recorrencia}" (tipo: ${typeof recorrencia})`);

    // Se tem recorrência, criar eventos futuros
    let eventosRecorrentes = [];
    if (recorrencia && recorrencia !== 'nenhuma' && recorrencia !== '') {
      console.log(`🔄 Iniciando criação de eventos recorrentes: ${recorrencia}`);
      eventosRecorrentes = await createRecurrentEvents({
        ...eventData,
        id: eventRef.id
      }, recorrencia, req.user.uid);
      console.log(`✅ Total de eventos recorrentes criados: ${eventosRecorrentes.length}`);
    } else {
      console.log(`⏭️ Sem recorrência. Valor: "${recorrencia}"`);
    }

    console.log(`🎉 Resposta final: ${1 + eventosRecorrentes.length} eventos no total`);

    res.status(201).json({
      message: 'Evento criado com sucesso',
      eventId: eventRef.id,
      event: { id: eventRef.id, ...eventData },
      eventosRecorrentes: eventosRecorrentes.length,
      totalCriados: 1 + eventosRecorrentes.length
    });

  } catch (error) {
    console.error('Erro ao criar evento:', error);
    res.status(500).json({ error: error.message });
  }
};

// Listar eventos
exports.listEvents = async (req, res) => {
  try {
    const { tipo, gcId, triboId } = req.query;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    console.log('📋 Listando eventos - Role:', userRole, 'GC:', userGcId, 'Tribe:', userTribeId);

    let query = db.collection('events');

    // REGRAS DE PERMISSÃO:
    // - Líder de GC: vê apenas eventos do seu GC
    // - Líder de Tribo: vê eventos dos GCs da sua tribo
    // - Coordenador: vê todos os eventos
    // - Membro: NÃO deve acessar este módulo (tratado no frontend)

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      // Líder de GC vê apenas seu GC
      if (!userGcId) {
        console.log('⚠️ Líder de GC sem gcId associado');
        return res.status(400).json({ 
          error: 'Seu usuário não está associado a nenhum GC',
          message: 'Entre em contato com o coordenador para associar seu usuário a um GC' 
        });
      }
      query = query.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      // Líder de Tribo vê eventos da sua tribo
      if (!userTribeId) {
        console.log('⚠️ Líder de tribo sem tribeId associado');
        return res.status(400).json({ 
          error: 'Seu usuário não está associado a nenhuma tribo',
          message: 'Entre em contato com o coordenador para associar seu usuário a uma tribo' 
        });
      }
      query = query.where('triboId', '==', userTribeId);
    } else if (userRole === 'membro' || userRole === 'member') {
      // Membros não devem acessar este módulo
      return res.status(403).json({ 
        error: 'Membros não têm permissão para acessar o módulo de frequência',
        message: 'Entre em contato com o líder do seu GC'
      });
    }
    // Coordenador não tem filtro inicial

    // Filtros adicionais (query params)
    if (tipo) query = query.where('tipo', '==', tipo);
    if (gcId) query = query.where('gcId', '==', gcId);
    if (triboId) query = query.where('triboId', '==', triboId);

    // Ordenar por data decrescente
    query = query.orderBy('data', 'desc');

    const snapshot = await query.limit(100).get();
    
    const events = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      data: doc.data().data?.toDate ? doc.data().data.toDate().toISOString() : doc.data().data
    }));

    console.log('✅ Total de eventos retornados:', events.length);

    res.json({ events, total: events.length });

  } catch (error) {
    console.error('❌ Erro ao listar eventos:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({ error: error.message, details: 'Erro ao buscar eventos' });
  }
};

// Buscar evento por ID
exports.getEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection('events').doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({ error: 'Evento não encontrado' });
    }

    const event = { id: doc.id, ...doc.data(), data: doc.data().data?.toDate() };

    res.json({ event });

  } catch (error) {
    console.error('Erro ao buscar evento:', error);
    res.status(500).json({ error: error.message });
  }
};

// Atualizar evento
exports.updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const eventDoc = await db.collection('events').doc(id).get();
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Evento não encontrado' });
    }

    const currentData = eventDoc.data();

    // Verificar permissão
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (currentData.gcId !== userGcId) {
        return res.status(403).json({ error: 'Sem permissão para editar este evento' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      if (currentData.triboId !== userTribeId) {
        return res.status(403).json({ error: 'Sem permissão para editar este evento' });
      }
    }

    // Não permitir alterar campos protegidos
    delete updates.criadoPor;
    delete updates.criadoEm;

    if (updates.data) {
      updates.data = new Date(updates.data);
    }

    await db.collection('events').doc(id).update({
      ...updates,
      atualizadoEm: FieldValue.serverTimestamp()
    });

    res.json({ message: 'Evento atualizado com sucesso' });

  } catch (error) {
    console.error('Erro ao atualizar evento:', error);
    res.status(500).json({ error: error.message });
  }
};

// Excluir evento
exports.deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const eventDoc = await db.collection('events').doc(id).get();

    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Evento não encontrado' });
    }

    const eventData = eventDoc.data();

    // Verificar permissão
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (eventData.gcId !== userGcId) {
        return res.status(403).json({ error: 'Sem permissão para excluir este evento' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      if (eventData.triboId !== userTribeId) {
        return res.status(403).json({ error: 'Sem permissão para excluir este evento' });
      }
    }

    await db.collection('events').doc(id).delete();

    res.json({ message: 'Evento excluído com sucesso' });

  } catch (error) {
    console.error('Erro ao excluir evento:', error);
    res.status(500).json({ error: error.message });
  }
};

// Marcar presença em evento
exports.markAttendance = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { membros, observacoes } = req.body;

    // Validações
    if (!membros || !Array.isArray(membros)) {
      return res.status(400).json({ error: 'Lista de membros é obrigatória' });
    }

    const eventDoc = await db.collection('events').doc(eventId).get();
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Evento não encontrado' });
    }

    const eventData = eventDoc.data();

    // Verificar permissão
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (eventData.gcId !== userGcId) {
        return res.status(403).json({ error: 'Sem permissão para marcar presença neste evento' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      if (eventData.triboId !== userTribeId) {
        return res.status(403).json({ error: 'Sem permissão para marcar presença neste evento' });
      }
    }

    const totalPresentes = membros.filter(m => m.presente).length;
    const totalAusentes = membros.filter(m => !m.presente).length;

    // Criar/atualizar registro de presença
    const attendanceData = {
      eventId,
      membros,
      totalPresentes,
      totalAusentes,
      observacoes: observacoes || '',
      marcadoPor: req.user.uid,
      marcadoEm: FieldValue.serverTimestamp()
    };

    const attendanceRef = db.collection('attendance').doc(`attendance_${eventId}`);
    await attendanceRef.set(attendanceData);

    // Atualizar contador de presenças dos membros
    const batch = db.batch();
    for (const membro of membros) {
      if (membro.presente) {
        const memberRef = db.collection('members').doc(membro.membroId);
        
        if (eventData.tipo === 'gc') {
          batch.update(memberRef, {
            'presencas.totalGCs': FieldValue.increment(1)
          });
        } else if (eventData.tipo === 'culto_a13') {
          batch.update(memberRef, {
            'presencas.totalCultosA13': FieldValue.increment(1)
          });
        } else if (eventData.tipo === 'culto_domingo') {
          batch.update(memberRef, {
            'presencas.totalCultosDomingo': FieldValue.increment(1)
          });
        }
      }
    }

    await batch.commit();

    // Atualizar status do evento
    await db.collection('events').doc(eventId).update({
      status: 'concluído',
      presencaMarcada: true
    });

    res.json({
      message: 'Presença marcada com sucesso',
      totalPresentes,
      totalAusentes
    });

  } catch (error) {
    console.error('Erro ao marcar presença:', error);
    res.status(500).json({ error: error.message });
  }
};

// Buscar presença de um evento
exports.getAttendance = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    const doc = await db.collection('attendance').doc(`attendance_${eventId}`).get();

    if (!doc.exists) {
      return res.json({ attendance: null });
    }

    res.json({ attendance: { id: doc.id, ...doc.data() } });

  } catch (error) {
    console.error('Erro ao buscar presença:', error);
    res.status(500).json({ error: error.message });
  }
};

// Estatísticas de eventos
exports.getEventStats = async (req, res) => {
  try {
    const { mes, ano } = req.query;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    let eventsQuery = db.collection('events');

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      eventsQuery = eventsQuery.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      eventsQuery = eventsQuery.where('triboId', '==', userTribeId);
    }

    if (mes && ano) {
      const startDate = new Date(ano, mes - 1, 1);
      const endDate = new Date(ano, mes, 0, 23, 59, 59);
      eventsQuery = eventsQuery.where('data', '>=', startDate).where('data', '<=', endDate);
    }

    const eventsSnapshot = await eventsQuery.get();
    const events = eventsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const totalEventos = events.length;
    const eventosGC = events.filter(e => e.tipo === 'gc').length;
    const eventosA13 = events.filter(e => e.tipo === 'culto_a13').length;
    const eventosDomingo = events.filter(e => e.tipo === 'culto_domingo').length;
    const eventosConcluidos = events.filter(e => e.status === 'concluído').length;

    // Buscar dados de presença
    const attendancePromises = events.map(e => 
      db.collection('attendance').doc(`attendance_${e.id}`).get()
    );
    const attendanceDocs = await Promise.all(attendancePromises);
    
    let totalPresentes = 0;
    let totalAusentes = 0;
    
    attendanceDocs.forEach(doc => {
      if (doc.exists) {
        const data = doc.data();
        totalPresentes += data.totalPresentes || 0;
        totalAusentes += data.totalAusentes || 0;
      }
    });

    const mediaPresenca = eventosConcluidos > 0 
      ? Math.round((totalPresentes / (totalPresentes + totalAusentes)) * 100)
      : 0;

    const stats = {
      totalEventos,
      eventosGC,
      eventosA13,
      eventosDomingo,
      eventosConcluidos,
      eventosAgendados: events.filter(e => e.status === 'agendado').length,
      totalPresentes,
      totalAusentes,
      mediaPresenca
    };

    res.json({ stats });

  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * FUNÇÃO AUXILIAR: Criar eventos recorrentes
 * Cria até 12 eventos futuros (3 meses para semanal, 12 meses para mensal)
 */
async function createRecurrentEvents(baseEvent, recorrencia, userId) {
  const createdEvents = [];
  const maxEvents = recorrencia === 'semanal' ? 12 : 12; // 12 semanas ou 12 meses
  
  try {
    const baseDate = new Date(baseEvent.data);
    
    console.log(`📅 Data base: ${baseDate.toISOString()}`);
    console.log(`📋 Tipo recorrência: ${recorrencia}`);
    console.log(`🔢 Criando ${maxEvents} eventos...`);
    
    for (let i = 1; i <= maxEvents; i++) {
      const newDate = new Date(baseDate);
      
      if (recorrencia === 'semanal') {
        // Adiciona 7 dias por iteração
        newDate.setDate(newDate.getDate() + (7 * i));
      } else if (recorrencia === 'mensal') {
        // Adiciona 1 mês por iteração
        newDate.setMonth(newDate.getMonth() + i);
      }
      
      console.log(`  ${i}. Criando evento para: ${newDate.toISOString()}`);
      
      // Criar evento recorrente (remover campos desnecessários)
      const recurrentEventData = {
        nome: baseEvent.nome,
        tipo: baseEvent.tipo,
        gcId: baseEvent.gcId,
        gcNome: baseEvent.gcNome,
        triboId: baseEvent.triboId,
        data: newDate,
        recorrencia: baseEvent.recorrencia,
        local: baseEvent.local,
        observacoes: `${baseEvent.observacoes || ''} [Recorrência ${i}/${maxEvents}]`.trim(),
        status: 'agendado',
        criadoPor: userId,
        criadoEm: FieldValue.serverTimestamp(),
        isRecorrente: true,
        eventoOriginalId: baseEvent.id
      };
      
      const eventRef = await db.collection('events').add(recurrentEventData);
      createdEvents.push({ id: eventRef.id, data: newDate.toISOString() });
      
      console.log(`  ✅ Evento ${i} criado: ${eventRef.id}`);
    }
    
    console.log(`🎉 Total criado com sucesso: ${createdEvents.length} eventos recorrentes`);
    
  } catch (error) {
    console.error('❌ Erro ao criar eventos recorrentes:', error);
  }
  
  return createdEvents;
}
