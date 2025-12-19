/**
 * Model: User
 * Representa os usuários do sistema (Líderes de GC, Tribo e IVV)
 */
class User {
  constructor(data) {
    this.id = data.id || null;
    this.name = data.name;
    this.email = data.email;
    this.role = data.role; // 'gc_leader', 'tribe_leader', 'ivv_admin'
    this.gc_id = data.gc_id || null;
    this.tribe_id = data.tribe_id || null;
    this.created_at = data.created_at || new Date().toISOString();
    this.updated_at = data.updated_at || new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      role: this.role,
      gc_id: this.gc_id,
      tribe_id: this.tribe_id,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = User;
