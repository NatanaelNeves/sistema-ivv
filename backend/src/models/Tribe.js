/**
 * Model: Tribe (Tribo)
 * Agrupamento de GCs
 */
class Tribe {
  constructor(data) {
    this.id = data.id || null;
    this.name = data.name;
    this.gc_list = data.gc_list || [];
    this.leader_id = data.leader_id;
    this.created_at = data.created_at || new Date().toISOString();
    this.updated_at = data.updated_at || new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      gc_list: this.gc_list,
      leader_id: this.leader_id,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = Tribe;
