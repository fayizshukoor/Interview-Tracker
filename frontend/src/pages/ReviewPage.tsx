import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { getCandidates, createCandidate } from '../api/candidateApi';
import {
  createReview,
  addManualQuestions,
  addRandomQuestions,
  getReviewQuestions,
  addPracticalTask,
  getPracticalTasks,
} from '../api/reviewApi';
import { getQuestions } from '../api/questionApi';
import { getPracticalQuestions } from '../api/practicalQuestionApi';
import type { Candidate } from '../types/candidate';
import type { ReviewTheoryQuestion, ReviewPracticalTask } from '../types/review';
import type { Question } from '../types/question';
import type { PracticalQuestion } from '../types/review';
import { formatExpectedAnswer, formatTextDisplay } from '../utils/formatExpectedAnswer';

type QuestionMode = 'manual' | 'random';

export default function ReviewPage() {
  const navigate = useNavigate();

  // ── Section 1: Candidate selection & inline quick-add ─────────────────────
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(true);
  const [candidatesError, setCandidatesError] = useState<string | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const comboboxRef = useRef<HTMLDivElement>(null);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [newCandidateName, setNewCandidateName] = useState('');
  const [creatingCandidate, setCreatingCandidate] = useState(false);
  const [quickAddError, setQuickAddError] = useState<string | null>(null);

  const [reviewId, setReviewId] = useState<string | null>(null);
  const [creatingReview, setCreatingReview] = useState(false);
  const [createReviewError, setCreateReviewError] = useState<string | null>(null);

  // ── Section 2: Question selection ─────────────────────────────────────────
  const [mode, setMode] = useState<QuestionMode>('manual');
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionFilter, setQuestionFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [addingManual, setAddingManual] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [randomCount, setRandomCount] = useState('10');
  const [randomTopic, setRandomTopic] = useState('');
  const [addingRandom, setAddingRandom] = useState(false);
  const [randomError, setRandomError] = useState<string | null>(null);

  // ── Section 3: Selected questions ─────────────────────────────────────────
  const [reviewQuestions, setReviewQuestions] = useState<ReviewTheoryQuestion[]>([]);
  const [reviewQuestionsError, setReviewQuestionsError] = useState<string | null>(null);

  // ── Section 4: Practical tasks pre-selection ──────────────────────────────
  const [practicalBank, setPracticalBank] = useState<PracticalQuestion[]>([]);
  const [practicalBankLoading, setPracticalBankLoading] = useState(false);
  const [practicalFilter, setPracticalFilter] = useState('');
  const [practicalTasks, setPracticalTasks] = useState<ReviewPracticalTask[]>([]);
  const [selectedPracticalIds, setSelectedPracticalIds] = useState<Set<string>>(new Set());
  const [addingPractical, setAddingPractical] = useState(false);
  const [practicalAddError, setPracticalAddError] = useState<string | null>(null);

  // ── Derived ───────────────────────────────────────────────────────────────
  const addedQuestionIds = useMemo(
    () => new Set(reviewQuestions.map((rq) => rq.questionId).filter(Boolean) as string[]),
    [reviewQuestions],
  );

  const allAdded =
    allQuestions.length > 0 &&
    allQuestions.every((q) => addedQuestionIds.has(q.id));

  const selectedCandidate = useMemo(
    () => candidates.find((c) => c.id === selectedCandidateId),
    [candidates, selectedCandidateId],
  );

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter((c) => c.name.toLowerCase().includes(q));
  }, [candidates, searchQuery]);

  const exactCandidateMatch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return candidates.some((c) => c.name.trim().toLowerCase() === q);
  }, [candidates, searchQuery]);

  const filteredQuestions = useMemo(() => {
    const q = questionFilter.trim().toLowerCase();
    if (!q) return allQuestions;
    return allQuestions.filter(
      (item) =>
        item.questionText.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q),
    );
  }, [allQuestions, questionFilter]);

  const filteredPracticalBank = useMemo(() => {
    const q = practicalFilter.trim().toLowerCase();
    if (!q) return practicalBank;
    return practicalBank.filter(
      (item) =>
        item.taskText.toLowerCase().includes(q) ||
        (item.expectedAnswer ?? '').toLowerCase().includes(q),
    );
  }, [practicalBank, practicalFilter]);

  // ── Data loading ──────────────────────────────────────────────────────────
  useEffect(() => {
    getCandidates()
      .then(setCandidates)
      .catch(() => setCandidatesError('Failed to load candidates.'))
      .finally(() => setCandidatesLoading(false));
  }, []);

  useEffect(() => {
    if (mode !== 'manual' || !reviewId) return;
    setQuestionsLoading(true);
    getQuestions()
      .then(setAllQuestions)
      .catch(() => setAllQuestions([]))
      .finally(() => setQuestionsLoading(false));
  }, [mode, reviewId]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (comboboxRef.current && !comboboxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const refreshReviewQuestions = useCallback(async (id: string) => {
    setReviewQuestionsError(null);
    try {
      const qs = await getReviewQuestions(id);
      setReviewQuestions(qs);
    } catch {
      setReviewQuestionsError('Failed to load review questions.');
    }
  }, []);

  const refreshPracticalTasks = useCallback(async (id: string) => {
    try {
      const tasks = await getPracticalTasks(id);
      setPracticalTasks(tasks);
    } catch {
      // ignore non-critical load errors for practical tasks
    }
  }, []);

  useEffect(() => {
    if (!reviewId) return;
    setPracticalBankLoading(true);
    getPracticalQuestions()
      .then(setPracticalBank)
      .catch(() => {/* non-critical */})
      .finally(() => setPracticalBankLoading(false));
    refreshPracticalTasks(reviewId);
  }, [reviewId, refreshPracticalTasks]);

  // ── Section 1 handlers ────────────────────────────────────────────────────
  function selectCandidate(candidate: Candidate) {
    setSelectedCandidateId(candidate.id);
    setSearchQuery(candidate.name);
    setDropdownOpen(false);
    setReviewId(null);
    setReviewQuestions([]);
    setPracticalTasks([]);
    setSelectedIds(new Set());
    setCreateReviewError(null);
  }

  function clearSelectedCandidate() {
    setSelectedCandidateId('');
    setSearchQuery('');
    setReviewId(null);
    setReviewQuestions([]);
    setPracticalTasks([]);
    setSelectedIds(new Set());
    setCreateReviewError(null);
    setDropdownOpen(true);
  }

  async function startReviewForCandidate(candidateId: string) {
    setCreatingReview(true);
    setCreateReviewError(null);
    try {
      const review = await createReview(candidateId);
      setReviewId(review.id);
      setSelectedIds(new Set());
      await refreshReviewQuestions(review.id);
    } catch (err: unknown) {
      setCreateReviewError(getApiErrorMessage(err, 'Failed to create review.'));
    } finally {
      setCreatingReview(false);
    }
  }

  async function handleCreateReview() {
    if (!selectedCandidateId) return;
    await startReviewForCandidate(selectedCandidateId);
  }

  async function handleQuickAddAndStart(nameToCreate: string) {
    const trimmed = nameToCreate.trim();
    if (!trimmed) return;

    setCreatingCandidate(true);
    setQuickAddError(null);
    setCreateReviewError(null);
    try {
      const created = await createCandidate(trimmed);
      setCandidates((prev) => [created, ...prev]);
      setSelectedCandidateId(created.id);
      setSearchQuery(created.name);
      setNewCandidateName('');
      setQuickAddOpen(false);
      setDropdownOpen(false);
      await startReviewForCandidate(created.id);
    } catch (err: unknown) {
      setQuickAddError(
        getApiErrorMessage(err, 'Failed to create candidate.'),
      );
    } finally {
      setCreatingCandidate(false);
    }
  }

  // ── Section 2 handlers ────────────────────────────────────────────────────
  function toggleQuestion(id: string) {
    if (addedQuestionIds.has(id)) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleAddManual() {
    if (!reviewId || selectedIds.size === 0) return;
    setAddingManual(true);
    setManualError(null);
    try {
      await addManualQuestions(reviewId, [...selectedIds]);
      setSelectedIds(new Set());
      await refreshReviewQuestions(reviewId);
    } catch (err: unknown) {
      setManualError(getApiErrorMessage(err, 'Failed to add questions.'));
    } finally {
      setAddingManual(false);
    }
  }

  async function handleAddRandom() {
    if (!reviewId) return;
    const count = parseInt(randomCount, 10);
    if (!count || count <= 0) {
      setRandomError('Enter a valid number greater than zero.');
      return;
    }
    setAddingRandom(true);
    setRandomError(null);
    try {
      await addRandomQuestions(reviewId, count, randomTopic.trim() || undefined);
      await refreshReviewQuestions(reviewId);
    } catch (err: unknown) {
      setRandomError(getApiErrorMessage(err, 'Failed to add random questions.'));
    } finally {
      setAddingRandom(false);
    }
  }

  // ── Section 4 handlers ────────────────────────────────────────────────────
  const addedPracticalTexts = new Set(practicalTasks.map((t) => t.taskText));

  function togglePractical(id: string) {
    setSelectedPracticalIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleAddPracticalTasks() {
    if (!reviewId || selectedPracticalIds.size === 0) return;
    setAddingPractical(true);
    setPracticalAddError(null);
    try {
      const toAdd = practicalBank.filter((q) => selectedPracticalIds.has(q.id));
      await Promise.all(
        toAdd.map((q) =>
          addPracticalTask(reviewId, q.taskText, q.expectedAnswer ?? undefined),
        ),
      );
      setSelectedPracticalIds(new Set());
      await refreshPracticalTasks(reviewId);
    } catch (err: unknown) {
      setPracticalAddError(
        getApiErrorMessage(err, 'Failed to add practical tasks.'),
      );
    } finally {
      setAddingPractical(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="review-page">
      <div className="review-page-header">
        <h1>Start a Review</h1>
        <p>Search for an existing candidate or add a new one inline, then pick questions and start.</p>
      </div>

      {/* ── Section 1: Candidate Selection ── */}
      <section className="card">
        <div className="section-header-row">
          <h2 className="card-title">1. Candidate Selection</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQuickAddOpen((prev) => !prev);
              setQuickAddError(null);
            }}
            disabled={creatingCandidate || creatingReview}
          >
            {quickAddOpen ? 'Cancel' : '+ New Candidate'}
          </button>
        </div>

        {candidatesLoading && <p style={{ color: 'var(--muted)' }}>Loading candidates…</p>}
        {candidatesError && <div className="alert alert-error">{candidatesError}</div>}

        {!candidatesLoading && !candidatesError && (
          <div className="candidate-selector-row">
            <div className="candidate-combobox" ref={comboboxRef}>
              <div className="candidate-combobox-input-wrap">
                <span className="candidate-combobox-icon" aria-hidden="true">🔍</span>
                <input
                  type="text"
                  className="input candidate-combobox-input"
                  placeholder="Search candidates by name…"
                  value={searchQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    setDropdownOpen(true);
                    if (selectedCandidate && val !== selectedCandidate.name) {
                      setSelectedCandidateId('');
                      setReviewId(null);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setDropdownOpen(false);
                  }}
                  disabled={creatingReview || creatingCandidate}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="candidate-combobox-clear"
                    onClick={clearSelectedCandidate}
                    aria-label="Clear candidate search"
                    title="Clear"
                  >
                    ×
                  </button>
                )}
              </div>

              {dropdownOpen && (
                <div className="candidate-combobox-menu" role="listbox">
                  {filteredCandidates.length === 0 ? (
                    <div className="candidate-combobox-empty">
                      No matching candidates found.
                    </div>
                  ) : (
                    filteredCandidates.map((c) => {
                      const isSelected = c.id === selectedCandidateId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          className={`candidate-combobox-item ${
                            isSelected ? 'candidate-combobox-item--selected' : ''
                          }`}
                          onClick={() => selectCandidate(c)}
                        >
                          <span>{c.name}</span>
                          <span className="candidate-combobox-date">
                            {new Date(c.createdAt).toLocaleDateString()}
                          </span>
                        </button>
                      );
                    })
                  )}

                  {searchQuery.trim() && !exactCandidateMatch && (
                    <button
                      type="button"
                      className="candidate-combobox-create"
                      disabled={creatingCandidate || creatingReview}
                      onClick={() => handleQuickAddAndStart(searchQuery)}
                    >
                      + Add &ldquo;{searchQuery.trim()}&rdquo; &amp; Create Review
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleCreateReview}
              disabled={!selectedCandidateId || creatingReview || Boolean(reviewId)}
            >
              {creatingReview
                ? 'Creating…'
                : reviewId
                  ? '✓ Review Created'
                  : 'Create Review'}
            </button>
          </div>
        )}

        {quickAddOpen && (
          <div className="quick-add-box">
            <label className="form-label" htmlFor="quick-candidate-name">
              Quick Add New Candidate
            </label>
            <div className="quick-add-row">
              <input
                id="quick-candidate-name"
                type="text"
                className="input"
                placeholder="Enter candidate full name"
                value={newCandidateName}
                onChange={(e) => setNewCandidateName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newCandidateName.trim()) {
                    handleQuickAddAndStart(newCandidateName);
                  }
                }}
                disabled={creatingCandidate || creatingReview}
                autoFocus
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleQuickAddAndStart(newCandidateName)}
                disabled={!newCandidateName.trim() || creatingCandidate || creatingReview}
              >
                {creatingCandidate ? 'Adding…' : 'Add & Create Review'}
              </button>
            </div>
            {quickAddError && (
              <div className="alert alert-error" style={{ marginTop: '0.6rem', marginBottom: 0 }}>
                {quickAddError}
              </div>
            )}
          </div>
        )}

        {createReviewError && (
          <div className="alert alert-error" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
            {createReviewError}
          </div>
        )}

        {reviewId && (
          <div className="alert alert-success" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
            ✓ Review ready for <strong>{selectedCandidate?.name}</strong> (ID: <code>{reviewId}</code>)
          </div>
        )}
      </section>

      {/* ── Section 2: Question Selection ── */}
      {reviewId && (
        <section className="card">
          <div className="section-header-row">
            <h2 className="card-title">2. Question Selection</h2>
          </div>

          <div className="mode-tabs" role="tablist" aria-label="Question selection mode">
            {(['manual', 'random'] as QuestionMode[]).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`mode-tab ${mode === m ? 'mode-tab--active' : ''}`}
              >
                {m === 'manual' ? 'Manual Pick' : 'Random Generate'}
              </button>
            ))}
          </div>

          {/* ── Manual mode ── */}
          {mode === 'manual' && (
            <>
              {questionsLoading && <p style={{ color: 'var(--muted)' }}>Loading questions…</p>}

              {!questionsLoading && allQuestions.length === 0 && (
                <p style={{ color: 'var(--muted)' }}>No questions in the bank yet.</p>
              )}

              {!questionsLoading && allQuestions.length > 0 && allAdded && (
                <p style={{ color: 'var(--muted)' }}>
                  All available questions have already been added.
                </p>
              )}

              {!questionsLoading && allQuestions.length > 0 && !allAdded && (
                <>
                  <div style={{ marginBottom: '0.75rem' }}>
                    <input
                      type="text"
                      className="input"
                      placeholder="Filter questions by text or topic…"
                      value={questionFilter}
                      onChange={(e) => setQuestionFilter(e.target.value)}
                    />
                  </div>
                  <div className="scroll-table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }} />
                          <th>Question</th>
                          <th>Topic</th>
                          <th style={{ width: '80px' }} />
                        </tr>
                      </thead>
                      <tbody>
                        {filteredQuestions.map((q) => {
                          const isAdded = addedQuestionIds.has(q.id);
                          const isSelected = selectedIds.has(q.id);
                          return (
                            <tr
                              key={q.id}
                              onClick={() => !isAdded && toggleQuestion(q.id)}
                              style={{
                                cursor: isAdded ? 'default' : 'pointer',
                                background: isAdded
                                  ? '#f8fafc'
                                  : isSelected
                                    ? '#eff6ff'
                                    : undefined,
                                opacity: isAdded ? 0.65 : 1,
                              }}
                            >
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={isAdded || isSelected}
                                  disabled={isAdded}
                                  onChange={() => toggleQuestion(q.id)}
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </td>
                              <td>{formatTextDisplay(q.questionText)}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>
                                <span className="badge">{q.topic}</span>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                {isAdded && <span className="badge badge-success">Added</span>}
                              </td>
                            </tr>
                          );
                        })}
                        {filteredQuestions.length === 0 && (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                              No questions match &ldquo;{questionFilter}&rdquo;.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  {manualError && <div className="alert alert-error">{manualError}</div>}
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAddManual}
                    disabled={selectedIds.size === 0 || addingManual}
                  >
                    {addingManual ? 'Adding…' : `Add Selected (${selectedIds.size})`}
                  </button>
                </>
              )}
            </>
          )}

          {/* ── Random mode ── */}
          {mode === 'random' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', maxWidth: '360px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="random-count">
                  Number of questions
                </label>
                <input
                  id="random-count"
                  type="number"
                  min={1}
                  className="input"
                  value={randomCount}
                  onChange={(e) => setRandomCount(e.target.value)}
                  disabled={addingRandom}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="random-topic">
                  Topic (optional)
                </label>
                <input
                  id="random-topic"
                  type="text"
                  className="input"
                  placeholder="e.g. JavaScript"
                  value={randomTopic}
                  onChange={(e) => setRandomTopic(e.target.value)}
                  disabled={addingRandom}
                />
              </div>
              {randomError && <div className="alert alert-error">{randomError}</div>}
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddRandom}
                disabled={addingRandom}
                style={{ alignSelf: 'flex-start' }}
              >
                {addingRandom ? 'Generating…' : 'Generate Random Questions'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* ── Section 4: Practical Task Selection ── */}
      {reviewId && (
        <section className="card">
          <h2 className="card-title">3. Practical Task Selection</h2>

          {practicalBankLoading && <p style={{ color: 'var(--muted)' }}>Loading practical bank…</p>}
          {!practicalBankLoading && practicalBank.length === 0 && (
            <p style={{ color: 'var(--muted)' }}>No practical questions in the bank yet.</p>
          )}

          {!practicalBankLoading && practicalBank.length > 0 && (
            <>
              <div style={{ marginBottom: '0.75rem' }}>
                <input
                  type="text"
                  className="input"
                  placeholder="Filter practical tasks…"
                  value={practicalFilter}
                  onChange={(e) => setPracticalFilter(e.target.value)}
                />
              </div>
              <div className="scroll-table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }} />
                      <th>Practical Task</th>
                      <th>Expected Answer</th>
                      <th style={{ width: '80px' }} />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPracticalBank.map((q) => {
                      const isAdded = addedPracticalTexts.has(q.taskText);
                      const isSelected = selectedPracticalIds.has(q.id);
                      return (
                        <tr
                          key={q.id}
                          onClick={() => !isAdded && togglePractical(q.id)}
                          style={{
                            cursor: isAdded ? 'default' : 'pointer',
                            background: isAdded
                              ? '#f8fafc'
                              : isSelected
                                ? '#eff6ff'
                                : undefined,
                            opacity: isAdded ? 0.65 : 1,
                          }}
                        >
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={isAdded || isSelected}
                              disabled={isAdded}
                              onChange={() => togglePractical(q.id)}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </td>
                          <td>{q.taskText}</td>
                          <td style={{ whiteSpace: 'pre-wrap' }}>
                            {formatExpectedAnswer(q.expectedAnswer ?? undefined)}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {isAdded && <span className="badge badge-success">Added</span>}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredPracticalBank.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                          No practical tasks match &ldquo;{practicalFilter}&rdquo;.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {practicalAddError && <div className="alert alert-error">{practicalAddError}</div>}
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddPracticalTasks}
                disabled={selectedPracticalIds.size === 0 || addingPractical}
              >
                {addingPractical ? 'Adding…' : `Add Selected (${selectedPracticalIds.size})`}
              </button>
            </>
          )}
        </section>
      )}

      {/* ── Review Progress Summary + Start Interview ── */}
      {reviewId && (
        <section className="card summary-card">
          <h2 className="card-title">Review Progress</h2>
          <div className="summary-grid">
            <div className="summary-stat">
              <div className="summary-stat-label">Candidate</div>
              <div className="summary-stat-value">{selectedCandidate?.name ?? '—'}</div>
            </div>
            <div className="summary-stat">
              <div className="summary-stat-label">Theory Questions</div>
              <div className="summary-stat-value">{reviewQuestions.length}</div>
            </div>
            <div className="summary-stat">
              <div className="summary-stat-label">Practical Tasks</div>
              <div className="summary-stat-value">{practicalTasks.length}</div>
            </div>
            <div className="summary-stat">
              <div className="summary-stat-label">Status</div>
              <div className="summary-stat-value">
                <span className="badge badge-warning">Draft</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => navigate(`/reviews/${reviewId}/interview`)}
          >
            Start Interview →
          </button>
        </section>
      )}

      {/* ── Selected Questions List ── */}
      {reviewId && (
        <section className="card">
          <h2 className="card-title">Selected Theory Questions ({reviewQuestions.length})</h2>
          {reviewQuestionsError && <div className="alert alert-error">{reviewQuestionsError}</div>}
          {reviewQuestions.length === 0 && !reviewQuestionsError && (
            <p style={{ color: 'var(--muted)' }}>No questions added yet.</p>
          )}
          {reviewQuestions.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>#</th>
                    <th>Question</th>
                    <th>Topic</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {reviewQuestions.map((q, i) => (
                    <tr key={q.id}>
                      <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
                      <td>{q.questionText}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className="badge">{q.topic}</span>
                      </td>
                      <td style={resultStyle(q.result)}>{q.result ?? 'Unmarked'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function resultStyle(result: 'correct' | 'incorrect' | null): React.CSSProperties {
  if (result === 'correct') return { color: '#15803d', fontWeight: 600 };
  if (result === 'incorrect') return { color: '#b91c1c', fontWeight: 600 };
  return { color: 'var(--muted)' };
}
