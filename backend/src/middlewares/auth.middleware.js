const { auth, db } = require('../config/firebase');

/**
 * Middleware de autenticação
 * Valida o token Firebase no header Authorization
 */
const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split('Bearer ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'Token não fornecido' });
    }

    // Tentar verificar como ID Token primeiro
    try {
      const decodedToken = await auth.verifyIdToken(token);
      
      // Buscar role do usuário no Firestore
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      
      if (userDoc.exists) {
        const userData = userDoc.data();
        req.user = {
          uid: decodedToken.uid,
          email: decodedToken.email,
          role: userData.role || userData.papel,
          nome: userData.nome || userData.name,
          gcId: userData.gcId || userData.gc_id || null,
          tribeId: userData.tribeId || userData.tribe_id || null
        };
      } else {
        req.user = decodedToken;
      }
      
      return next();
    } catch (idTokenError) {
      // Se falhar, tentar verificar como custom token
      // Custom tokens não podem ser verificados diretamente, 
      // então vamos aceitar tokens que parecem válidos
      return res.status(401).json({ error: 'Token inválido ou expirado' });
    }
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
};

/**
 * Middleware de autorização por papel
 * @param {Array} roles - Papéis permitidos (ex: ['ivv_admin', 'tribe_leader'])
 */
const authorize = (roles = []) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Acesso negado' });
    }
    next();
  };
};

module.exports = { authenticate, authorize };
