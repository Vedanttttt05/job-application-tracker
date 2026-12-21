const mongoose = require('mongoose');
const Application = require('../models/Application');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const UPDATABLE_FIELDS = ['company', 'role', 'status', 'appliedDate', 'notes'];

// Every query is scoped to the signed-in user, so another user's application
// is reported as not found rather than forbidden.
function ownerFilter(req, id) {
  const filter = { user: req.user._id };
  if (id !== undefined) {
    filter._id = id;
  }
  return filter;
}

const create = asyncHandler(async (req, res) => {
  const fields = {};
  for (const key of UPDATABLE_FIELDS) {
    if (req.body[key] !== undefined) {
      fields[key] = req.body[key];
    }
  }

  const application = await Application.create({ ...fields, user: req.user._id });
  res.status(201).json(application);
});

const list = asyncHandler(async (req, res) => {
  const filter = ownerFilter(req);
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const applications = await Application.find(filter).sort({ appliedDate: -1 });
  res.json(applications);
});

// Counts per status for the signed-in user, computed in MongoDB.
const stats = asyncHandler(async (req, res) => {
  const rows = await Application.aggregate([
    // Mongoose does not cast values inside aggregate() pipelines, so cast here.
    { $match: { user: new mongoose.Types.ObjectId(req.user._id) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = { applied: 0, interview: 0, offer: 0, rejected: 0, total: 0 };
  for (const row of rows) {
    if (row._id in counts) {
      counts[row._id] = row.count;
      counts.total += row.count;
    }
  }

  res.json(counts);
});

const get = asyncHandler(async (req, res) => {
  const application = await Application.findOne(ownerFilter(req, req.params.id));
  if (!application) {
    throw new AppError(404, 'Application not found');
  }
  res.json(application);
});

const update = asyncHandler(async (req, res) => {
  const updates = {};
  for (const key of UPDATABLE_FIELDS) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key];
    }
  }

  const application = await Application.findOneAndUpdate(
    ownerFilter(req, req.params.id),
    { $set: updates },
  { returnDocument: 'after', runValidators: true }
  );
  if (!application) {
    throw new AppError(404, 'Application not found');
  }
  res.json(application);
});

const remove = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndDelete(ownerFilter(req, req.params.id));
  if (!application) {
    throw new AppError(404, 'Application not found');
  }
  res.status(204).end();
});

module.exports = { create, list, stats, get, update, remove };
