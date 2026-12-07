const STORAGE_PREFIX = 'bac-f3:';

function readTable(tableName) {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${tableName}`);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    console.warn(`Erreur de lecture localStorage (${tableName}):`, err);
    return {};
  }
}

function writeTable(tableName, data) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${tableName}`, JSON.stringify(data));
  } catch (err) {
    console.warn(`Erreur d'écriture localStorage (${tableName}):`, err);
  }
}

export function createLocalDatabase() {
  function createStore(tableName, keyField) {
    return {
      async get(key) {
        const table = readTable(tableName);
        return table[key] ?? null;
      },
      async getAll() {
        const table = readTable(tableName);
        return Object.values(table);
      },
      async put(record) {
        const table = readTable(tableName);
        const key = record[keyField];
        if (!key) throw new Error(`Clé manquante (${keyField}) pour ${tableName}`);
        table[key] = { ...table[key], ...record, updatedAt: new Date().toISOString() };
        writeTable(tableName, table);
        return table[key];
      },
      async delete(key) {
        const table = readTable(tableName);
        delete table[key];
        writeTable(tableName, table);
      }
    };
  }

  return {
    progress: createStore('progress', 'lessonId'),
    reviews: createStore('reviews', 'cardId'),
    async transaction(_mode, _tables, callback) {
      return await callback();
    }
  };
}