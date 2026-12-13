// CONTROLLER: website texts and the "Our work" gallery.
const settingsModel = require('../models/settingsModel');
const workModel = require('../models/workModel');

const getSettings = (q, s) => s.json(settingsModel.get());
const putSettings = (q, s) => s.json(settingsModel.update(q.body));
const listWork = (q, s) => s.json(workModel.list());
const addWork = (q, s) => { const w = workModel.add(q.body.image, q.body.caption); w ? s.status(201).json(w) : s.status(400).json({ error: 'Add a JPG, PNG or WebP photo under 2 MB' }); };
const removeWork = (q, s) => { workModel.remove(q.params.id); s.json({ ok: true }); };

module.exports = { getSettings, putSettings, listWork, addWork, removeWork };
