const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const FieldValue = admin.firestore.FieldValue;
const { auditLog } = 

// Listar visitantes
exports.listVisitors = async (req, res) => {
  try {
    const { status, gcId, triboId, origem, mes } = req.query;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    console.log('📋 Listando visitantes - Role:', userRole);

    let query = db.collection('visitors');

    // REGRAS DE PERMISSÃO
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (!userGcId) {
        return res.status(400).json({ 
          error: 'Seu usuário não está associado a nenhum GC',
          message: 'Entre em contato com o coordenador'
        });
      }
      query = query.where('gcVisitadoId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      if (!userTribeId) {
        return res.status(400).json({ 
          error: 'Seu usuário não está associado a nenhuma tribo',
          message: 'Entre em contato com o coordenador'
        });
      }
      query = query.where('triboId', '==', userTribeId);
    }
    // Coordenador vê todos

    // Filtros adicionais
    if (status) query = query.where('status', '==', status);
    if (gcId) query = query.where('gcVisitadoId', '==', gcId);
    if (triboId && userRole !== 'lider_tribo' && userRole !== 'tribe_leader' && userRole !== 'supervisor') {
      query = query.where('triboId', '==', triboId);
    }
    if (origem) query = query.where('origem', '==', origem);

    const snapshot = await query.limit(100).get();
    
    let visitors = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      dataVisita: doc.data().dataVisita?.toDate ? doc.data().dataVisita.toDate().toISOString() : doc.data().dataVisita,
      dataUltimoContato: doc.data().dataUltimoContato?.toDate ? doc.data().dataUltimoContato.toDate().toISOString() : doc.data().dataUltimoContato,
      criadoEm: doc.data().criadoEm?.toDate ? doc.data().criadoEm.toDate().toISOString() : doc.data().criadoEm
    }));

    // Ordenar no código (já que não temos índice)
    visitors.sort((a, b) => new Date(b.dataVisita) - new Date(a.dataVisita));

    // Filtro por mês (cliente)
    if (mes) {
      const [ano, mesNum] = mes.split('-');
      visitors = visitors.filter(v => {
        const data = new Date(v.dataVisita);
        return data.getFullYear() === parseInt(ano) && (data.getMonth() + 1) === parseInt(mesNum);
      });
    }

    console.log('✅ Total de visitantes retornados:', visitors.length);

    res.json({ visitors, total: visitors.length });

  } catch (error) {
    console.error('❌ Erro ao listar visitantes:', error);
    res.status(500).json({ error: error.message });
  }
};

// Criar visitante
exports.createVisitor = async (req, res) => {
  try {
    const { nome, telefone, email, idade, gcVisitadoId, origem, observacoes, dataVisita } = req.body;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    console.log('📝 Criando visitante - Role:', userRole);

    if (!nome || !telefone || !gcVisitadoId || !origem) {
      return res.status(400).json({ error: 'Nome, telefone, GC e origem são obrigatórios' });
    }

    // Buscar dados do GC
    const gcDoc = await db.collection('gcs').doc(gcVisitadoId).get();
    if (!gcDoc.exists) {
      return res.status(404).json({ error: 'GC não encontrado' });
    }

    const gcData = gcDoc.data();
    const triboId = gcData.tribe_id;

    // VALIDAR PERMISSÕES
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (gcVisitadoId !== userGcId) {
        return res.status(403).json({ error: 'Você só pode cadastrar visitantes no seu próprio GC' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      if (triboId !== userTribeId) {
        return res.status(403).json({ error: 'Você só pode cadastrar visitantes em GCs da sua tribo' });
      }
    }

    const visitorData = {
      nome,
      telefone,
      email: email || '',
      idade: idade || null,
      gcVisitadoId,
      gcVisitadoNome: gcData.name,
      triboId,
      dataVisita: dataVisita || new Date().toISOString(),
      origem,
      status: 'novo',
      acompanhamentoPor: req.user.uid,
      observacoes: observacoes || '',
      dataUltimoContato: new Date().toISOString(),
      historico: [],
      convertidoEm: null,
      criadoEm: FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp()
    };

    const visitorRef = await db.collection('visitors').add(visitorData);

    console.log('✅ Visitante criado:', visitorRef.id);

    // Registrar auditoria
    await auditLog('create', 'visitor', visitorRef.id, null, visitorData, req);

    res.status(201).json({
      message: 'Visitante cadastrado com sucesso',
      visitorId: visitorRef.id,
      visitor: { id: visitorRef.id, ...visitorData }
    });

  } catch (error) {
    console.error('❌ Erro ao criar visitante:', error);
    res.status(500).json({ error: error.message });
  }
};

// Atualizar visitante
exports.updateVisitor = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    const visitorDoc = await db.collection('visitors').doc(id).get();
    if (!visitorDoc.exists) {
      return res.status(404).json({ error: 'Visitante não encontrado' });
    }

    const visitorData = visitorDoc.data();

    // VALIDAR PERMISSÕES
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (visitorData.gcVisitadoId !== userGcId) {
        return res.status(403).json({ error: 'Você só pode editar visitantes do seu GC' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      if (visitorData.triboId !== userTribeId) {
        return res.status(403).json({ error: 'Você só pode editar visitantes da sua tribo' });
      }
    }

    updates.atualizadoEm = FieldValue.serverTimestamp();
    await db.collection('visitors').doc(id).update(updates);

    console.log('✅ Visitante atualizado:', id);

    res.json({ message: 'Visitante atualizado com sucesso' });

  } catch (error) {
    console.error('❌ Erro ao atualizar visitante:', error);
    res.status(500).json({ error: error.message });
  }
};

// Registrar contato/acompanhamento
exports.registerContact = async (req, res) => {
  try {
    const { id } = req.params;
    const { observacao, tipo } = req.body;

    const visitorDoc = await db.collection('visitors').doc(id).get();
    if (!visitorDoc.exists) {
      return res.status(404).json({ error: 'Visitante não encontrado' });
    }

    const novoContato = {
      data: new Date().toISOString(),
      tipo: tipo || 'ligacao',
      observacao,
      por: req.user.uid,
      porNome: req.user.nome || req.user.email
    };

    await db.collection('visitors').doc(id).update({
      historico: FieldValue.arrayUnion(novoContato),
      dataUltimoContato: new Date().toISOString(),
      status: 'acompanhado',
      atualizadoEm: FieldValue.serverTimestamp()
    });

    console.log('✅ Contato registrado para visitante:', id);

    res.json({ message: 'Contato registrado com sucesso', contato: novoContato });

  } catch (error) {
    console.error('❌ Erro ao registrar contato:', error);
    res.status(500).json({ error: error.message });
  }
};

// Converter visitante em membro
exports.convertToMember = async (req, res) => {
  try {
    const { id } = req.params;

    const visitorDoc = await db.collection('visitors').doc(id).get();
    if (!visitorDoc.exists) {
      return res.status(404).json({ error: 'Visitante não encontrado' });
    }

    const visitorData = visitorDoc.data();

    // Criar membro
    const memberData = {
      nome: visitorData.nome,
      telefone: visitorData.telefone,
      email: visitorData.email,
      dataNascimento: null,
      gcId: visitorData.gcVisitadoId,
      status: 'ativo',
      statusEspiritual: 'novo_convertido',
      presencas: {
        totalGCs: 0,
        totalCultosA13: 0,
        totalCultosDomingo: 0
      },
      origemVisitante: id,
      criadoPor: req.user.uid,
      criadoEm: FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp()
    };

    const memberRef = await db.collection('members').add(memberData);

    // Atualizar visitante
    await db.collection('visitors').doc(id).update({
      status: 'membro',
      convertidoEm: memberRef.id,
      atualizadoEm: FieldValue.serverTimestamp()
    });

    console.log('✅ Visitante convertido em membro:', memberRef.id);

    res.json({ 
      message: 'Visitante convertido em membro com sucesso!',
      memberId: memberRef.id 
    });

  } catch (error) {
    console.error('❌ Erro ao converter visitante:', error);
    res.status(500).json({ error: error.message });
  }
};

// Excluir visitante
exports.deleteVisitor = async (req, res) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;

    // Apenas coordenador pode excluir
    if (userRole !== 'coordenador' && userRole !== 'coordenador_ivv' && userRole !== 'ivv_admin') {
      return res.status(403).json({ error: 'Apenas coordenadores podem excluir visitantes' });
    }

    await db.collection('visitors').doc(id).delete();

    console.log('✅ Visitante excluído:', id);

    res.json({ message: 'Visitante excluído com sucesso' });

  } catch (error) {
    console.error('❌ Erro ao excluir visitante:', error);
    res.status(500).json({ error: error.message });
  }
};

// Estatísticas de visitantes
exports.getStats = async (req, res) => {
  try {
    const { mes, gcId, triboId } = req.query;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    let query = db.collection('visitors');

    // Aplicar filtros de permissão
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      query = query.where('gcVisitadoId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      query = query.where('triboId', '==', userTribeId);
    }

    if (gcId) query = query.where('gcVisitadoId', '==', gcId);
    if (triboId) query = query.where('triboId', '==', triboId);

    const snapshot = await query.get();
    
    const visitors = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Calcular estatísticas
    const stats = {
      totalVisitantes: visitors.length,
      novos: visitors.filter(v => v.status === 'novo').length,
      acompanhados: visitors.filter(v => v.status === 'acompanhado').length,
      convertidos: visitors.filter(v => v.status === 'convertido').length,
      membros: visitors.filter(v => v.status === 'membro').length,
      arquivados: visitors.filter(v => v.status === 'arquivado').length,
      taxaConversao: visitors.length > 0 ? ((visitors.filter(v => v.status === 'membro').length / visitors.length) * 100).toFixed(1) : 0,
      porOrigem: {
        gc: visitors.filter(v => v.origem === 'GC').length,
        cultoA13: visitors.filter(v => v.origem === 'Culto A13').length,
        domingo: visitors.filter(v => v.origem === 'Domingo').length
      }
    };

    res.json({ stats });

  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: error.message });
  }
};