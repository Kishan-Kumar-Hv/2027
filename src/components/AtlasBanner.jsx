import React from 'react';
import { Database, RefreshCw, AlertCircle } from 'lucide-react';

export default function AtlasBanner({ dbStatus, onRetry, retrying }) {
  if (dbStatus?.connected) return null;

  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-[#FFFBF0] p-5 shadow-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Connect your MongoDB Atlas database
            </h2>
            <p className="mt-1 text-sm text-muted">
              {dbStatus?.needsUri
                ? 'Paste your MongoDB Atlas connection string into a .env file in the project root as MONGODB_URI so all your 2027 goals and monthly scores persist to the cloud.'
                : dbStatus?.error || 'Could not reach MongoDB Atlas right now.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <code className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-ink">
                MONGODB_URI=mongodb+srv://USER:PASS@CLUSTER.mongodb.net/tracker2027
              </code>
            </div>
            {!dbStatus?.needsUri && dbStatus?.error && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-red-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Tip: Check that your IP address is allowed in Atlas Network Access.
              </p>
            )}
          </div>
        </div>
        <button
          onClick={onRetry}
          disabled={retrying}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 shadow-sm transition hover:bg-amber-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
          {retrying ? 'Checking…' : 'Retry connection'}
        </button>
      </div>
    </div>
  );
}
