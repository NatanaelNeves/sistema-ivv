/**
 * Model: GC (Grupo de Crescimento)
 * Representa uma célula da igreja
 */
class GC {
  constructor(data) {
    this.id = data.id || null;
    this.name = data.name;
    this.tribe_id = data.tribe_id;
    this.leader_id = data.leader_id;
    this.created_at = data.created_at || new Date().toISOString();
    this.updated_at = data.updated_at || new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      tribe_id: this.tribe_id,
      leader_id: this.leader_id,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = GC;
