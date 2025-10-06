// models/prediction.js
const { Schema, model } = require('mongoose');

const PredictionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'Usuario', index: true, required: false },
    date: { type: Date, required: true },   // YYYY-MM-DD interpretado a UTC
    temp: { type: Number, required: true },
    source: { type: String, default: 'ml' },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

// Único por usuario + fecha (si no hay usuario aún, se permite null)
// Nota: Para permitir varios usuarios y una predicción por día por usuario
PredictionSchema.index({ user: 1, date: 1 }, { unique: true, partialFilterExpression: { user: { $exists: true } } });

module.exports = model('Prediction', PredictionSchema);
