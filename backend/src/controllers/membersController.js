const { db, admin } = require('../config/firebase');
const FieldValue = admin.firestore.FieldValue;

/**
 * CRUD DE MEMBROS
 * Gerencia membros vinculados aos GCs
 */

// Listar membros com filtros e permissões por role
exports.listMembers = async (req, res) => {
  try {
    const { gcId, status, search } = req.query;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    console.log('📋 Listando membros - Role:', userRole, 'GC:', userGcId, 'Tribe:', userTribeId);

    let query = db.collection('members');

    // Aplicar filtros baseados em permissões
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      // Líder de GC vê apenas seus membros
      if (!userGcId) {
        console.log('⚠️ Líder de GC sem gcId associado');
        return res.status(400).json({ 
          error: 'Seu usuário não está associado a nenhum GC',
          message: 'Entre em contato com o coordenador para associar seu usuário a um GC'
        });
      }
      query = query.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader' || userRole === 'supervisor') {
      // Líder de Tribo vê membros da sua tribo
      if (!userTribeId) {
        console.log('⚠️ Líder de tribo sem tribeId associado');
        return res.status(400).json({ 
          error: 'Seu usuário não está associado a nenhuma tribo',
          message: 'Entre em contato com o coordenador para associar seu usuário a uma tribo'
        });
      }
      
      // Buscar GCs da tribo primeiro
      const gcsSnapshot = await db.collection('gcs').where('tribe_id', '==', userTribeId).get();
      const gcIds = gcsSnapshot.docs.map(doc => doc.id);
      
      console.log('🔍 GCs da tribo:', gcIds);
      
      if (gcIds.length === 0) {
        return res.json({ members: [], total: 0 });
      }
      
      // Usar 'in' para filtrar múltiplos GCs (máximo 10 por query)
      if (gcIds.length <= 10) {
        query = query.where('gcId', 'in', gcIds);
      } else {
        // Se tiver mais de 10, fazer múltiplas queries
        const chunks = [];
        for (let i = 0; i < gcIds.length; i += 10) {
          chunks.push(gcIds.slice(i, i + 10));
        }
        
        const allMembers = [];
        for (const chunk of chunks) {
          const snapshot = await db.collection('members').where('gcId', 'in', chunk).get();
          allMembers.push(...snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }
        
        // Aplicar filtros adicionais
        let members = allMembers;
        if (status) members = members.filter(m => m.status === status);
        if (search) {
          const searchLower = search.toLowerCase();
          members = members.filter(m => 
            m.nome?.toLowerCase().includes(searchLower) ||
            m.telefone?.includes(search) ||
            m.email?.toLowerCase().includes(searchLower)
          );
        }
        
        console.log('✅ Total de membros retornados:', members.length);
        return res.json({ members, total: members.length });
      }
    }
    // Coordenador pode ver todos ou filtrar
    else {
      if (gcId) query = query.where('gcId', '==', gcId);
    }

    // Filtros adicionais
    if (status) query = query.where('status', '==', status);

    const snapshot = await query.get();
    
    let members = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Aplicar busca por texto (se houver)
    if (search) {
      const searchLower = search.toLowerCase();
      members = members.filter(m => 
        m.nome?.toLowerCase().includes(searchLower) ||
        m.telefone?.includes(search) ||
        m.email?.toLowerCase().includes(searchLower)
      );
    }

    console.log('✅ Total de membros retornados:', members.length);

    res.json({ members, total: members.length });

  } catch (error) {
    console.error('❌ Erro ao listar membros:', error);
    res.status(500).json({ error: error.message });
  }
};

// Buscar membro por ID
exports.getMember = async (req, res) => {
  try {
    const { id } = req.params;
    const memberDoc = await db.collection('members').doc(id).get();

    if (!memberDoc.exists) {
      return res.status(404).json({ error: 'Membro não encontrado' });
    }

    const member = { id: memberDoc.id, ...memberDoc.data() };

    // Verificar permissão
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (member.gcId !== userGcId) {
        return res.status(403).json({ error: 'Sem permissão para acessar este membro' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      if (member.triboId !== userTribeId) {
        return res.status(403).json({ error: 'Sem permissão para acessar este membro' });
      }
    }

    // Buscar dados do GC e Tribo
    const [gcDoc, tribeDoc] = await Promise.all([
      db.collection('gcs').doc(member.gcId).get(),
      db.collection('tribes').doc(member.triboId).get()
    ]);

    member.gcNome = gcDoc.exists ? gcDoc.data().name : 'N/A';
    member.triboNome = tribeDoc.exists ? tribeDoc.data().name : 'N/A';

    res.json({ member });

  } catch (error) {
    console.error('Erro ao buscar membro:', error);
    res.status(500).json({ error: error.message });
  }
};

// Criar novo membro
exports.createMember = async (req, res) => {
  try {
    const { nome, telefone, email, dataNascimento, gcId, status, statusEspiritual } = req.body;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    console.log('📝 Criando membro - Role:', userRole, 'GC Usuario:', userGcId, 'GC Destino:', gcId);

    // Validações
    if (!nome || !gcId) {
      return res.status(400).json({ error: 'Nome e GC são obrigatórios' });
    }

    // REGRAS DE PERMISSÃO:
    // - Líder de GC: só pode adicionar no próprio GC
    // - Líder de Tribo: só pode adicionar em GCs da sua tribo
    // - Coordenador: pode adicionar em qualquer GC

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (gcId !== userGcId) {
        return res.status(403).json({ error: 'Você só pode adicionar membros no seu próprio GC' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      const gcDoc = await db.collection('gcs').doc(gcId).get();
      if (!gcDoc.exists || gcDoc.data().tribe_id !== userTribeId) {
        return res.status(403).json({ error: 'Você só pode adicionar membros em GCs da sua tribo' });
      }
    }

    const memberData = {
      nome,
      telefone: telefone || '',
      email: email || '',
      dataNascimento: dataNascimento || null,
      gcId,
      status: status || 'ativo',
      statusEspiritual: statusEspiritual || 'membro',
      presencas: {
        totalGCs: 0,
        totalCultosA13: 0,
        totalCultosDomingo: 0
      },
      criadoPor: req.user.uid,
      criadoEm: FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp()
    };

    const memberRef = await db.collection('members').add(memberData);

    console.log('✅ Membro criado:', memberRef.id, 'por', userRole);

    res.status(201).json({
      message: 'Membro criado com sucesso',
      memberId: memberRef.id,
      member: { id: memberRef.id, ...memberData }
    });

  } catch (error) {
    console.error('❌ Erro ao criar membro:', error);
    res.status(500).json({ error: error.message });
  }
};

// Atualizar membro
exports.updateMember = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    const memberDoc = await db.collection('members').doc(id).get();
    if (!memberDoc.exists) {
      return res.status(404).json({ error: 'Membro não encontrado' });
    }

    const memberData = memberDoc.data();

    console.log('✏️ Editando membro:', id, 'Role:', userRole, 'GC membro:', memberData.gcId);

    // REGRAS DE PERMISSÃO:
    // - Líder de GC: só pode editar membros do próprio GC
    // - Líder de Tribo: só pode editar membros dos GCs da tribo
    // - Coordenador: pode editar qualquer membro

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      if (memberData.gcId !== userGcId) {
        return res.status(403).json({ error: 'Você só pode editar membros do seu próprio GC' });
      }
      // Líder de GC não pode transferir para outro GC
      if (updates.gcId && updates.gcId !== userGcId) {
        return res.status(403).json({ error: 'Você não pode transferir membros para outro GC' });
      }
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      // Verificar se o membro atual pertence à tribo
      const currentGcDoc = await db.collection('gcs').doc(memberData.gcId).get();
      if (!currentGcDoc.exists || currentGcDoc.data().tribe_id !== userTribeId) {
        return res.status(403).json({ error: 'Você só pode editar membros dos GCs da sua tribo' });
      }
      // Se está transferindo, verificar se o novo GC também é da tribo
      if (updates.gcId && updates.gcId !== memberData.gcId) {
        const newGcDoc = await db.collection('gcs').doc(updates.gcId).get();
        if (!newGcDoc.exists || newGcDoc.data().tribe_id !== userTribeId) {
          return res.status(403).json({ error: 'Você só pode transferir membros dentro da sua tribo' });
        }
      }
    }

    updates.atualizadoEm = FieldValue.serverTimestamp();
    await db.collection('members').doc(id).update(updates);

    console.log('✅ Membro atualizado:', id);

    res.json({
      message: 'Membro atualizado com sucesso',
      member: { id, ...memberData, ...updates }
    });

  } catch (error) {
    console.error('❌ Erro ao atualizar membro:', error);
    res.status(500).json({ error: error.message });
  }
};

// Excluir membro (soft delete)
exports.deleteMember = async (req, res) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    const memberDoc = await db.collection('members').doc(id).get();
    if (!memberDoc.exists) {
      return res.status(404).json({ error: 'Membro não encontrado' });
    }

    const memberData = memberDoc.data();

    console.log('🗑️ Excluindo membro:', id, 'Role:', userRole);

    // REGRAS DE PERMISSÃO:
    // - Líder de GC: NÃO pode excluir, apenas marcar como inativo
    // - Líder de Tribo: NÃO pode excluir, apenas marcar como inativo
    // - Coordenador: pode excluir permanentemente

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      return res.status(403).json({ 
        error: 'Você não pode excluir membros permanentemente. Use "Marcar como Inativo" no lugar.' 
      });
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      return res.status(403).json({ 
        error: 'Você não pode excluir membros permanentemente. Use "Marcar como Inativo" no lugar.' 
      });
    }

    // Apenas coordenador chega aqui
    await db.collection('members').doc(id).delete();

    console.log('✅ Membro excluído permanentemente:', id);

    res.json({ message: 'Membro excluído com sucesso' });

  } catch (error) {
    console.error('❌ Erro ao excluir membro:', error);
    res.status(500).json({ error: error.message });
  }
};

// Transferir membro entre GCs
exports.transferMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { newGcId } = req.body;

    if (!newGcId) {
      return res.status(400).json({ error: 'Novo GC é obrigatório' });
    }

    const memberDoc = await db.collection('members').doc(id).get();
    if (!memberDoc.exists) {
      return res.status(404).json({ error: 'Membro não encontrado' });
    }

    const memberData = memberDoc.data();

    // Buscar novo GC
    const newGcDoc = await db.collection('gcs').doc(newGcId).get();
    if (!newGcDoc.exists) {
      return res.status(404).json({ error: 'Novo GC não encontrado' });
    }

    const newGcData = newGcDoc.data();
    const newTribeId = newGcData.tribe_id;

    // Verificar permissão
    const userRole = req.user.role;
    const userTribeId = req.user.tribeId;

    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      return res.status(403).json({ error: 'Líder de GC não pode transferir membros' });
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      // Líder de tribo só pode transferir dentro da mesma tribo
      if (memberData.triboId !== userTribeId || newTribeId !== userTribeId) {
        return res.status(403).json({ error: 'Só pode transferir membros dentro da mesma tribo' });
      }
    }

    // Realizar transferência
    await db.collection('members').doc(id).update({
      gcId: newGcId,
      triboId: newTribeId,
      status: 'transferido',
      transferidoEm: FieldValue.serverTimestamp(),
      transferidoPor: req.user.uid
    });

    // Log de auditoria
    await db.collection('memberLogs').add({
      memberId: id,
      action: 'transfer',
      from: { gcId: memberData.gcId, triboId: memberData.triboId },
      to: { gcId: newGcId, triboId: newTribeId },
      performedBy: req.user.uid,
      performedAt: FieldValue.serverTimestamp()
    });

    res.json({ message: 'Membro transferido com sucesso' });

  } catch (error) {
    console.error('Erro ao transferir membro:', error);
    res.status(500).json({ error: error.message });
  }
};

// Estatísticas de membros
exports.getMemberStats = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userGcId = req.user.gcId;
    const userTribeId = req.user.tribeId;

    let membersQuery = db.collection('members');

    // Aplicar filtros baseados em permissões
    if (userRole === 'lider_gc' || userRole === 'gc_leader') {
      membersQuery = membersQuery.where('gcId', '==', userGcId);
    } else if (userRole === 'lider_tribo' || userRole === 'tribe_leader') {
      membersQuery = membersQuery.where('triboId', '==', userTribeId);
    }

    const snapshot = await membersQuery.get();
    const members = snapshot.docs.map(doc => doc.data());

    const stats = {
      total: members.length,
      ativos: members.filter(m => m.status === 'ativo').length,
      ausentes: members.filter(m => m.status === 'ausente').length,
      visitantes: members.filter(m => m.status === 'visitante').length,
      transferidos: members.filter(m => m.status === 'transferido').length,
      inativos: members.filter(m => m.status === 'inativo').length
    };

    res.json({ stats });

  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: error.message });
  }
};
