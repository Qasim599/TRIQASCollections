// MODEL: the data store. The whole database is one JSON file (data.json).
const fs = require('fs');
const { DATA_FILE, SEED_FILE } = require('../config');

const seed = JSON.parse(fs.readFileSync(SEED_FILE));

const load = () => {
  try { return JSON.parse(fs.readFileSync(DATA_FILE)); }
  catch {
    const d = { products: seed, orders: [], quotes: [], users: [], sessions: {} };
    fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));
    return d;
  }
};
const save = d => fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));

module.exports = { load, save };
