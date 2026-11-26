const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

function loadEnvUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const envPath = path.join(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const idx = line.indexOf('=');
      if (idx > 0 && line.slice(0, idx).trim() === 'MONGODB_URI') {
        return line.slice(idx + 1).trim();
      }
    }
  }
  return 'mongodb://127.0.0.1:27017/mbti_db';
}

function scoreRichness(doc) {
  return (
    (Array.isArray(doc.strengths) ? doc.strengths.length : 0) +
    (Array.isArray(doc.weaknesses) ? doc.weaknesses.length : 0) +
    (Array.isArray(doc.development_advice) ? doc.development_advice.length : 0) +
    (Array.isArray(doc.dimensions) ? doc.dimensions.length : 0)
  );
}

async function cleanupDuplicatePersonalities() {
  const uri = loadEnvUri();
  await mongoose.connect(uri);
  const collection = mongoose.connection.db.collection('personalitydetailinfos');

  const docs = await collection.find({}).sort({ _id: 1 }).toArray();
  const grouped = new Map();
  for (const doc of docs) {
    const key = String(doc.type || '').toUpperCase().trim();
    if (!key) continue;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(doc);
  }

  const idsToDelete = [];
  for (const [type, list] of grouped.entries()) {
    if (list.length <= 1) continue;
    list.sort((a, b) => {
      const diff = scoreRichness(b) - scoreRichness(a);
      if (diff !== 0) return diff;
      return String(a._id).localeCompare(String(b._id));
    });
    const [keeper, ...duplicates] = list;
    console.log(`Type ${type}: keeping ${keeper._id} (score=${scoreRichness(keeper)}), removing ${duplicates.length} duplicates`);
    for (const dup of duplicates) {
      idsToDelete.push(dup._id);
    }
  }

  if (idsToDelete.length > 0) {
    const res = await collection.deleteMany({ _id: { $in: idsToDelete } });
    console.log(`Deleted ${res.deletedCount} duplicate personality records.`);
  } else {
    console.log('No duplicate personality records found.');
  }

  await collection.createIndex({ type: 1 }, { unique: true });
  const finalCount = await collection.countDocuments();
  console.log(`Final personalitydetailinfos count: ${finalCount}`);
  await mongoose.disconnect();
}

cleanupDuplicatePersonalities().catch((err) => {
  console.error('Failed to cleanup duplicate personalities:', err);
  process.exit(1);
});
