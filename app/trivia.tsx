'use client';
import { useEffect, useState } from 'react';
import { IconArrowLeft, IconPlus } from '@tabler/icons-react';
import AuthForm from './components/auth-form';
import Sidebar from './components/sidebar';
import Topbar from './components/topbar';
import QuestionCard from './components/question-card';
import ActivationPanel from './components/activation-panel';
import QuestionLineup from './components/question-lineup';
import QuestionEditor from './components/question-editor';
import type { QuestionDraft } from './components/question-editor';
import Leaderboard from './components/leaderboard';
import QuizHistory from './components/quiz-history';
import NewQuizDialog from './components/new-quiz-dialog';
import Notices from './components/notices';
import { useLiveState } from './hooks/use-live-state';
import type { QuestionRow } from '@/lib/types';

const blankQuestion: QuestionDraft = {
  prompt: '',
  scripture_reference: '',
  options: ['', '', '', ''],
  correct_index: 0,
  marks: 10,
  wrong_penalty: 1,
  duration: 30,
};

export default function Trivia() {
  const [archive, setArchive] = useState('');
  const [view, setView] = useState<'questions' | 'results'>('questions');
  const [selected, setSelected] = useState<number | null>(null);
  const [editor, setEditor] = useState<{ draft: QuestionDraft } | null>(null);
  const [newQuizOpen, setNewQuizOpen] = useState(false);
  const { state, loading, error, setError, notice, busy, act, offset } = useLiveState(archive);

  const master = state?.user.role === 'master';
  const historical = Boolean(state?.quiz.archived_at);
  const active = state?.active ?? null;
  const open = Boolean(active?.open);
  const questions = state?.questions ?? [];
  const currentQuizId = state?.quizzes.find((quiz) => !quiz.archived_at)?.id ?? '';

  useEffect(() => {
    setSelected(null);
  }, [active?.id]);

  useEffect(() => {
    if (historical) setEditor(null);
  }, [historical]);

  function signOut() {
    setArchive('');
    setView('questions');
    setEditor(null);
    setNewQuizOpen(false);
    void act('auth/logout');
  }

  function showView(next: 'questions' | 'results') {
    setView(next);
    if (next === 'questions') setArchive('');
  }

  function selectQuiz(id: string) {
    setArchive(id === currentQuizId ? '' : id);
    setView('results');
  }

  function editQuestion(question: QuestionRow) {
    setEditor({
      draft: {
        id: question.id,
        prompt: question.prompt,
        scripture_reference: question.scripture_reference,
        options: question.options,
        correct_index: question.correct_index,
        marks: question.marks,
        wrong_penalty: question.wrong_penalty,
        duration: question.duration,
      },
    });
  }

  async function saveQuestion(draft: QuestionDraft) {
    const saved = await act('questions/save', draft, 'Question saved.');
    if (saved) {
      setEditor(null);
      document.getElementById('question-lineup')?.scrollIntoView({ block: 'start' });
    }
    return saved;
  }

  async function startQuiz(title: string) {
    const started = await act('quizzes/new', { title }, 'New quiz started.');
    if (started) {
      setArchive('');
      setView('questions');
      setNewQuizOpen(false);
    }
    return started;
  }

  return (
    <div className={master ? 'shell workspace-shell' : 'shell'}>
      {master && state && <Sidebar state={state} view={view} busy={busy} onView={showView} onSignOut={signOut} />}
      <Topbar user={state?.user ?? null} view={view} busy={busy} onSignOut={signOut} />
      <main>
        {loading ? (
          <div className="card empty">Getting the room ready…</div>
        ) : !state ? (
          <AuthForm
            busy={busy}
            onAuthenticate={(mode, username, password) => act(`auth/${mode}`, { username, password })}
          />
        ) : (
          <>
            {master && (
              <div className="page-heading">
                <div>
                  <div className="eyebrow">QUIZ WORKSPACE</div>
                  <h1>{view === 'questions' ? 'Questions' : 'Results'}</h1>
                  <p>
                    {view === 'questions'
                      ? `Manage questions for ${state.quiz.title}.`
                      : historical
                        ? `Reviewing ${state.quiz.title}.`
                        : 'Follow every player and their live quiz standing.'}
                  </p>
                </div>
                <div className="heading-actions">
                  {view === 'questions' && !historical && (
                    <button
                      className="primary"
                      disabled={busy}
                      aria-haspopup="dialog"
                      aria-controls="question-editor-modal"
                      onClick={() => setEditor({ draft: { ...blankQuestion, options: ['', '', '', ''] } })}
                    >
                      <IconPlus size={18} aria-hidden="true" />
                      Add question
                    </button>
                  )}
                  {view === 'results' &&
                    (historical ? (
                      <button className="secondary" disabled={busy} onClick={() => setArchive('')}>
                        <IconArrowLeft size={16} aria-hidden="true" />
                        Back to current quiz
                      </button>
                    ) : (
                      <button
                        className="primary"
                        disabled={busy}
                        aria-haspopup="dialog"
                        aria-controls="new-quiz-dialog"
                        onClick={() => setNewQuizOpen(true)}
                      >
                        <IconPlus size={18} aria-hidden="true" />
                        Start new quiz
                      </button>
                    ))}
                  <div className="room-pill">
                    <span className="live-dot" />
                    {historical ? 'ARCHIVED QUIZ' : 'Quiz master'}
                  </div>
                </div>
              </div>
            )}

            {master && view === 'results' && (
              <div className="stats">
                <div>
                  <span>THE QUIZ</span>
                  <strong>{state.quiz.title}</strong>
                </div>
                <div>
                  <span>PLAYERS IN THE COMMUNITY</span>
                  <strong>
                    {state.playerCount}
                    <small> players</small>
                  </strong>
                </div>
                <div>
                  <span>QUESTIONS CREATED</span>
                  <strong>{questions.length}</strong>
                </div>
              </div>
            )}

            {historical && master && (
              <div className="archive-banner">
                <span>This is an archived quiz. It is read-only, and players see the final standings.</span>
              </div>
            )}

            <div className={master && view === 'results' ? 'dashboard results-layout' : 'dashboard focused-layout'}>
              <div className="main-column">
                {!master && (
                  <QuestionCard
                    active={active}
                    historical={historical}
                    open={open}
                    selected={selected}
                    busy={busy}
                    offset={offset.current}
                    onSelect={setSelected}
                    onSubmit={() => {
                      if (selected !== null && active) {
                        void act('answer', { activation_id: active.id, option_index: selected }, 'Answer submitted.');
                      }
                    }}
                  />
                )}

                {master && view === 'questions' && (
                  <>
                    <ActivationPanel
                      active={active}
                      open={open}
                      busy={busy}
                      offset={offset.current}
                      onClose={() => void act('questions/close')}
                    />
                    <QuestionLineup
                      questions={questions}
                      open={open}
                      historical={false}
                      busy={busy}
                      onEdit={editQuestion}
                      onActivate={(question) => void act('questions/activate', { id: question.id })}
                    />
                  </>
                )}

                {master && view === 'results' && (
                  <>
                    {!historical && (
                      <QuizHistory
                        quizzes={state.quizzes}
                        currentQuizId={currentQuizId}
                        selectedId={archive || currentQuizId}
                        busy={busy}
                        onSelect={selectQuiz}
                      />
                    )}
                    {historical && (
                      <QuestionLineup
                        questions={questions}
                        open={false}
                        historical
                        busy={busy}
                        onEdit={() => undefined}
                        onActivate={() => undefined}
                      />
                    )}
                  </>
                )}
              </div>

              {master && view === 'results' && (
                <aside>
                  <Leaderboard
                    rows={state.leaderboard}
                    playerCount={state.playerCount}
                    username={state.user.username}
                  />
                </aside>
              )}
            </div>

            {master && view === 'questions' && !historical && editor && (
              <QuestionEditor
                initial={editor.draft}
                busy={busy}
                error={error}
                onSave={saveQuestion}
                onClose={() => setEditor(null)}
              />
            )}

            {master && view === 'results' && newQuizOpen && (
              <NewQuizDialog busy={busy} error={error} onConfirm={startQuiz} onClose={() => setNewQuizOpen(false)} />
            )}
          </>
        )}
        <Notices error={error} notice={notice} onDismissError={() => setError('')} />
      </main>
      <footer>
        <span>CASA BIBLE TRIVIA</span>
        <span>Growing in the Word, together.</span>
        <span>CASA COMMUNITY</span>
      </footer>
    </div>
  );
}
