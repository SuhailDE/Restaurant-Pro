import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const COLLECTIONS = [
  'users',
  'categories',
  'foods',
  'orders',
  'reservations',
  'reviews',
  'coupons',
  'payments',
  'tableslots',
];

let storeCache = null;

function ensureStoreLoaded() {
  if (storeCache) return storeCache;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      storeCache = {};
      for (const name of COLLECTIONS) {
        storeCache[name] = Array.isArray(parsed[name]) ? parsed[name] : [];
      }
      return storeCache;
    } catch {
      // Fall through to clean store
    }
  }
  storeCache = {};
  for (const name of COLLECTIONS) {
    storeCache[name] = [];
  }
  persistStore();
  return storeCache;
}

function persistStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(storeCache, null, 2), 'utf-8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function generateObjectId() {
  return crypto.randomBytes(12).toString('hex');
}

function getNestedValue(obj, dotPath) {
  if (!dotPath) return undefined;
  return dotPath.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

function matchesCondition(value, condition) {
  if (condition && typeof condition === 'object' && !Array.isArray(condition) && !(condition instanceof Date)) {
    const keys = Object.keys(condition);
    const hasOperator = keys.some((k) => k.startsWith('$'));
    if (hasOperator) {
      for (const op of keys) {
        if (op === '$regex') {
          const flags = condition.$options || '';
          const regex = condition.$regex instanceof RegExp ? condition.$regex : new RegExp(condition.$regex, flags);
          if (!regex.test(String(value ?? ''))) return false;
        } else if (op === '$options') {
          continue;
        } else if (op === '$gte') {
          if (value == null || value < condition.$gte) return false;
        } else if (op === '$gt') {
          if (value == null || value <= condition.$gt) return false;
        } else if (op === '$lte') {
          if (value == null || value > condition.$lte) return false;
        } else if (op === '$lt') {
          if (value == null || value >= condition.$lt) return false;
        } else if (op === '$in') {
          const arr = Array.isArray(condition.$in) ? condition.$in : [];
          if (!arr.some((item) => String(item) === String(value))) return false;
        } else if (op === '$ne') {
          if (String(value) === String(condition.$ne)) return false;
        }
      }
      return true;
    }
  }
  if (value instanceof Date && condition instanceof Date) {
    return value.getTime() === condition.getTime();
  }
  return String(value) === String(condition);
}

function matchesQuery(doc, query = {}) {
  if (!query || Object.keys(query).length === 0) return true;
  for (const [key, cond] of Object.entries(query)) {
    if (key === '$or' && Array.isArray(cond)) {
      const anyMatch = cond.some((sub) => matchesQuery(doc, sub));
      if (!anyMatch) return false;
      continue;
    }
    if (key === '$and' && Array.isArray(cond)) {
      const allMatch = cond.every((sub) => matchesQuery(doc, sub));
      if (!allMatch) return false;
      continue;
    }
    const val = getNestedValue(doc, key);
    if (!matchesCondition(val, cond)) return false;
  }
  return true;
}

function applySelect(doc, selectStr) {
  if (!selectStr || !doc) return doc;
  const copy = structuredClone(doc);
  const tokens = selectStr.trim().split(/\s+/);
  const exclusions = tokens.filter((t) => t.startsWith('-')).map((t) => t.slice(1));
  const inclusions = tokens.filter((t) => !t.startsWith('-') && !t.startsWith('+'));

  if (inclusions.length > 0) {
    const result = { _id: copy._id };
    for (const field of inclusions) {
      if (field in copy) result[field] = copy[field];
    }
    return result;
  }
  for (const field of exclusions) {
    delete copy[field];
  }
  return copy;
}

const POPULATE_COLLECTION_MAP = {
  category: 'categories',
  user: 'users',
  food: 'foods',
  order: 'orders',
  'items.food': 'foods',
};

function populateDoc(doc, populateSpecs, defaultHiddenFields = { users: ['password', 'resetPasswordToken', 'resetPasswordExpire'] }) {
  if (!doc || populateSpecs.length === 0) return doc;
  const store = ensureStoreLoaded();
  const copy = structuredClone(doc);

  for (const spec of populateSpecs) {
    const fieldPath = typeof spec === 'string' ? spec : spec.path;
    const selectFields = typeof spec === 'object' ? spec.select : null;
    const targetCollection = POPULATE_COLLECTION_MAP[fieldPath];
    if (!targetCollection) continue;

    if (fieldPath === 'items.food' && Array.isArray(copy.items)) {
      copy.items = copy.items.map((item) => {
        if (!item.food) return item;
        const found = store[targetCollection].find((r) => String(r._id) === String(item.food));
        if (!found) return item;
        let popObj = structuredClone(found);
        if (selectFields) popObj = applySelect(popObj, selectFields);
        return { ...item, food: popObj };
      });
    } else if (copy[fieldPath]) {
      const refId = typeof copy[fieldPath] === 'object' ? copy[fieldPath]._id : copy[fieldPath];
      const found = store[targetCollection].find((r) => String(r._id) === String(refId));
      if (found) {
        let popObj = structuredClone(found);
        for (const hidden of defaultHiddenFields[targetCollection] || []) {
          delete popObj[hidden];
        }
        if (selectFields) popObj = applySelect(popObj, selectFields);
        copy[fieldPath] = popObj;
      }
    }
  }
  return copy;
}

class LocalQuery {
  constructor(collectionName, mode, args) {
    this.collectionName = collectionName;
    this.mode = mode;
    this.args = args;
    this._sort = null;
    this._skip = 0;
    this._limit = 0;
    this._select = null;
    this._populates = [];
    this._excludePassword = collectionName === 'users';
  }

  sort(sortObj) {
    this._sort = sortObj;
    return this;
  }

  skip(n) {
    this._skip = Number(n) || 0;
    return this;
  }

  limit(n) {
    this._limit = Number(n) || 0;
    return this;
  }

  select(str) {
    this._select = str;
    if (str && str.includes('+password')) {
      this._excludePassword = false;
    }
    return this;
  }

  populate(pathOrObj, select) {
    if (typeof pathOrObj === 'string') {
      this._populates.push({ path: pathOrObj, select });
    } else if (Array.isArray(pathOrObj)) {
      pathOrObj.forEach((p) => this._populates.push(typeof p === 'string' ? { path: p } : p));
    } else if (pathOrObj && typeof pathOrObj === 'object') {
      this._populates.push(pathOrObj);
    }
    return this;
  }

  lean() {
    return this;
  }

  async exec() {
    const store = ensureStoreLoaded();
    const list = store[this.collectionName] || [];

    if (this.mode === 'findOne' || this.mode === 'findById') {
      const found =
        this.mode === 'findById'
          ? list.find((d) => String(d._id) === String(this.args.id))
          : list.find((d) => matchesQuery(d, this.args.query));
      if (!found) return null;
      let doc = structuredClone(found);
      if (this._excludePassword) delete doc.password;
      if (this._select) doc = applySelect(doc, this._select);
      doc = populateDoc(doc, this._populates);
      return wrapDoc(this.collectionName, doc);
    }

    let results = list.filter((d) => matchesQuery(d, this.args.query)).map((d) => structuredClone(d));

    if (this._sort) {
      const sortEntries = Object.entries(this._sort);
      results.sort((a, b) => {
        for (const [field, dir] of sortEntries) {
          const av = getNestedValue(a, field);
          const bv = getNestedValue(b, field);
          if (av === bv) continue;
          if (av == null) return 1;
          if (bv == null) return -1;
          const cmp = av > bv ? 1 : -1;
          return dir === -1 || dir === 'desc' ? -cmp : cmp;
        }
        return 0;
      });
    }

    if (this._skip > 0) {
      results = results.slice(this._skip);
    }
    if (this._limit > 0) {
      results = results.slice(0, this._limit);
    }

    results = results.map((doc) => {
      if (this._excludePassword) delete doc.password;
      if (this._select) doc = applySelect(doc, this._select);
      doc = populateDoc(doc, this._populates);
      return wrapDoc(this.collectionName, doc);
    });

    return results;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

function wrapDoc(collectionName, data) {
  if (!data) return null;
  const doc = { ...data };
  Object.defineProperty(doc, 'save', {
    enumerable: false,
    value: async function () {
      const store = ensureStoreLoaded();
      const idx = store[collectionName].findIndex((r) => String(r._id) === String(this._id));
      const now = new Date().toISOString();
      const clean = { ...this, updatedAt: now };
      if (idx >= 0) {
        // Preserve hidden fields like password if omitted on doc instance
        store[collectionName][idx] = { ...store[collectionName][idx], ...clean };
      } else {
        store[collectionName].push(clean);
      }
      persistStore();
      return this;
    },
  });
  Object.defineProperty(doc, 'toObject', {
    enumerable: false,
    value: function () {
      return structuredClone(this);
    },
  });
  return doc;
}

export function createLocalModel(collectionName, defaultsFn = (d) => d) {
  return {
    collectionName,
    find(query = {}) {
      return new LocalQuery(collectionName, 'find', { query });
    },
    findOne(query = {}) {
      return new LocalQuery(collectionName, 'findOne', { query });
    },
    findById(id) {
      return new LocalQuery(collectionName, 'findById', { id });
    },
    async create(payload) {
      const store = ensureStoreLoaded();
      const items = Array.isArray(payload) ? payload : [payload];
      const created = [];
      for (const item of items) {
        const now = new Date().toISOString();
        const doc = defaultsFn({
          _id: item._id || generateObjectId(),
          createdAt: item.createdAt || now,
          updatedAt: item.updatedAt || now,
          ...structuredClone(item),
        });
        store[collectionName].push(doc);
        created.push(wrapDoc(collectionName, doc));
      }
      persistStore();
      return Array.isArray(payload) ? created : created[0];
    },
    async insertMany(items) {
      return this.create(items);
    },
    findByIdAndUpdate(id, update, options = {}) {
      const store = ensureStoreLoaded();
      const idx = store[collectionName].findIndex((d) => String(d._id) === String(id));
      const execPromise = (async () => {
        if (idx === -1) return null;
        const current = store[collectionName][idx];
        const next = structuredClone(current);
        if (update.$inc) {
          for (const [k, v] of Object.entries(update.$inc)) {
            next[k] = (Number(next[k]) || 0) + Number(v);
          }
        }
        if (update.$push) {
          for (const [k, v] of Object.entries(update.$push)) {
            if (!Array.isArray(next[k])) next[k] = [];
            next[k].push(v);
          }
        }
        const setFields = update.$set ? update.$set : Object.fromEntries(Object.entries(update).filter(([k]) => !k.startsWith('$')));
        Object.assign(next, setFields, { updatedAt: new Date().toISOString() });
        store[collectionName][idx] = next;
        persistStore();
        const result = options.new !== false ? next : current;
        const copy = structuredClone(result);
        if (collectionName === 'users') delete copy.password;
        return copy;
      })();

      return {
        populate: () => execPromise,
        select: () => execPromise,
        then: (res, rej) => execPromise.then(res, rej),
      };
    },
    async findByIdAndDelete(id) {
      const store = ensureStoreLoaded();
      const idx = store[collectionName].findIndex((d) => String(d._id) === String(id));
      if (idx === -1) return null;
      const [removed] = store[collectionName].splice(idx, 1);
      persistStore();
      return removed;
    },
    async deleteMany(query = {}) {
      const store = ensureStoreLoaded();
      const before = store[collectionName].length;
      store[collectionName] = store[collectionName].filter((d) => !matchesQuery(d, query));
      const deletedCount = before - store[collectionName].length;
      persistStore();
      return { deletedCount };
    },
    async countDocuments(query = {}) {
      const store = ensureStoreLoaded();
      return store[collectionName].filter((d) => matchesQuery(d, query)).length;
    },
  };
}
