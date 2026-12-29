import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const state = {
  connected: false,
  error: null,
  needsUri: false,
  dbName: process.env.MONGODB_DB_NAME || 'tracker2027',
};

function looksLikePlaceholder(uri) {
  if (!uri) return true;
  return (
    uri.includes('<username>') ||
    uri.includes('<password>') ||
    uri.includes('<cluster>') ||
    uri.trim() === ''
  );
}

export function getDbStatus() {
  return {
    connected: mongoose.connection.readyState === 1,
    readyState: mongoose.connection.readyState,
    dbName: mongoose.connection.name || state.dbName,
    needsUri: state.needsUri,
    error: state.error,
  };
}

export async function connectMongo() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'tracker2027';

  if (looksLikePlaceholder(uri)) {
    state.connected = false;
    state.needsUri = true;
    state.error =
      'Add your MongoDB Atlas connection string as MONGODB_URI in .env to enable cloud persistence.';
    console.warn('[mongo] MONGODB_URI is not configured yet. Waiting for Atlas URI in .env.');
    return false;
  }

  state.needsUri = false;
  state.error = null;

  try {
    await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 8000,
    });
    state.connected = true;
    state.dbName = mongoose.connection.name || dbName;
    console.log(`[mongo] Connected to MongoDB Atlas database "${state.dbName}"`);
    return true;
  } catch (err) {
    state.connected = false;
    state.error = err.message || 'Failed to connect to MongoDB Atlas';
    console.error('[mongo] Connection failed:', state.error);
    return false;
  }
}

mongoose.connection.on('disconnected', () => {
  state.connected = false;
});
mongoose.connection.on('connected', () => {
  state.connected = true;
  state.error = null;
});
