import { useState, useEffect } from 'react';
import { getApiErrorMessage } from '../api/client';
import { getCandidates, createCandidate } from '../api/candidateApi';
import type { Candidate } from '../types/candidate';

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [name, setName]             = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function fetchCandidates() {
    setLoading(true);
    setError(null);
    try {
      const data = await getCandidates();
      setCandidates(data);
    } catch {
      setError('Failed to load candidates. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCandidates();
  }, []);

  async function handleAddCandidate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await createCandidate(name.trim());
      setName('');
      await fetchCandidates();
    } catch (err: unknown) {
      setSubmitError(getApiErrorMessage(err, 'Failed to create candidate.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: '0.2rem' }}>Candidates</h1>
          <p style={{ margin: 0, opacity: 0.75, fontSize: '0.95rem' }}>
            Add and manage candidates for your upcoming interviews.
          </p>
        </div>
        {!loading && !error && (
          <span
            style={{
              padding: '0.35rem 0.85rem',
              borderRadius: 999,
              fontSize: '0.85rem',
              fontWeight: 600,
              background: 'rgba(99, 102, 241, 0.14)',
              color: '#6366f1',
              border: '1px solid rgba(99, 102, 241, 0.25)',
            }}
          >
            {candidates.length} {candidates.length === 1 ? 'Candidate' : 'Candidates'}
          </span>
        )}
      </div>

      <div className="card">
        <form onSubmit={handleAddCandidate} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            className="input"
            type="text"
            placeholder="Enter candidate full name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={submitting}
            style={{ flex: '1 1 240px' }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || !name.trim()}
          >
            {submitting ? 'Adding…' : '+ Add Candidate'}
          </button>
        </form>

        {submitError && (
          <div className="alert alert-error" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
            {submitError}
          </div>
        )}
      </div>

      <div className="card">
        {loading && <p style={{ margin: 0, opacity: 0.75 }}>Loading candidates…</p>}

        {!loading && error && (
          <div className="alert alert-error" style={{ margin: 0 }}>{error}</div>
        )}

        {!loading && !error && candidates.length === 0 && (
          <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem', opacity: 0.75 }}>
            <p style={{ margin: 0, fontWeight: 500 }}>No candidates yet.</p>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
              Add your first candidate above to get started.
            </p>
          </div>
        )}

        {!loading && !error && candidates.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.65rem' }}>
            {candidates.map((c) => {
              const initial = c.name.trim().charAt(0).toUpperCase() || '?';
              return (
                <li
                  key={c.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.85rem',
                    padding: '0.75rem 0.9rem',
                    borderRadius: '0.65rem',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    background: 'rgba(148, 163, 184, 0.05)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {initial}
                    </span>
                    <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.name}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.82rem', opacity: 0.7, flexShrink: 0 }}>
                    Added {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
