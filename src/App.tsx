import { useState } from 'react';
import {
  Brain,
  Sparkles,
  FileText,
  Layers,
  CheckCircle2,
  XCircle,
  RotateCw,
  Upload,
  KeyRound,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  SAMPLE_NOTES,
  StudyDeck,
  generateStudyDeck,
} from './services/studyGenerator';

export default function App() {
  const [notes, setNotes] = useState(SAMPLE_NOTES);
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [deck, setDeck] = useState<StudyDeck | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'flashcards' | 'quiz'>('flashcards');

  // Flashcard state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Quiz state
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const handleGenerate = async () => {
    if (!notes.trim()) return;
    setLoading(true);
    try {
      const generated = await generateStudyDeck(notes, apiKey);
      setDeck(generated);
      setCardIdx(0);
      setFlipped(false);
      setAnswers({});
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setNotes(text.slice(0, 12000));
  };

  const totalQuiz = deck?.quiz.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const correctCount =
    deck?.quiz.filter((q) => answers[q.id] === q.correctIndex).length ?? 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/75 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight leading-none">StudyForge AI</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Transform notes &amp; docs into flashcards, summaries, and interactive quizzes
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowKeyInput((s) => !s)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-violet-400" />
            {apiKey ? 'Gemini API Connected' : 'Optional Gemini API Key'}
          </button>
        </div>

        {showKeyInput && (
          <div className="max-w-6xl mx-auto px-4 pb-3 flex items-center gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste Gemini API key (stays in browser memory only; leave blank for instant offline NLP mode)"
              className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-violet-400"
            />
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Input Panel */}
        <section className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <FileText className="w-4 h-4 text-violet-400" /> Source Material
            </h2>
            <label className="text-xs text-violet-300 hover:text-violet-200 flex items-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import .txt / .md
              <input
                type="file"
                accept=".txt,.md,.csv,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={14}
            placeholder="Paste lecture notes, technical documentation, or an article..."
            className="w-full rounded-2xl bg-slate-900/80 border border-slate-800 p-4 text-sm text-slate-200 leading-relaxed focus:outline-none focus:border-violet-500 resize-none"
          />

          <button
            onClick={handleGenerate}
            disabled={loading || !notes.trim()}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-400 hover:to-fuchsia-400 disabled:opacity-50 font-semibold text-sm text-white flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20 transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Synthesizing Study Deck...' : 'Generate Flashcards & Quiz'}
          </button>
        </section>

        {/* Right: Interactive Output Panel */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          {!deck ? (
            <div className="flex-1 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 flex flex-col items-center justify-center p-10 text-center">
              <Layers className="w-10 h-10 text-violet-400/70 mb-3" />
              <h3 className="font-semibold text-base text-slate-200">Ready to forge your deck</h3>
              <p className="text-sm text-slate-400 max-w-md mt-1">
                Click <span className="text-violet-300 font-medium">Generate Flashcards &amp; Quiz</span> to
                try it immediately with the sample Computer Science notes—no API key required.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-base">{deck.title}</h2>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                      {deck.mode === 'gemini-api' ? 'Gemini AI' : 'Instant Local NLP'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {deck.flashcards.length} flashcards • {deck.quiz.length} quiz questions
                  </p>
                </div>

                <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 gap-1">
                  {(['flashcards', 'quiz', 'summary'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setActiveTab(t)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition cursor-pointer ${
                        activeTab === t
                          ? 'bg-violet-500 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === 'flashcards' && deck.flashcards[cardIdx] && (
                <div className="flex flex-col gap-4">
                  <div
                    onClick={() => setFlipped((f) => !f)}
                    className="min-h-[260px] rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/60 border border-slate-700/80 hover:border-violet-500/60 p-8 flex flex-col items-center justify-center text-center cursor-pointer transition shadow-xl relative"
                  >
                    <span className="absolute top-4 left-4 text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                      {flipped ? 'Answer' : deck.flashcards[cardIdx].tag}
                    </span>
                    <span className="absolute top-4 right-4 text-xs text-slate-500 flex items-center gap-1">
                      <RotateCw className="w-3.5 h-3.5" /> Click to flip
                    </span>
                    <p className="text-lg font-medium leading-relaxed text-slate-100 max-w-xl">
                      {flipped ? deck.flashcards[cardIdx].back : deck.flashcards[cardIdx].front}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => {
                        setFlipped(false);
                        setCardIdx((i) => (i - 1 + deck.flashcards.length) % deck.flashcards.length);
                      }}
                      className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-sm flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" /> Prev
                    </button>
                    <span className="text-xs text-slate-400 font-mono">
                      Card {cardIdx + 1} / {deck.flashcards.length}
                    </span>
                    <button
                      onClick={() => {
                        setFlipped(false);
                        setCardIdx((i) => (i + 1) % deck.flashcards.length);
                      }}
                      className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-sm flex items-center gap-1 cursor-pointer"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'quiz' && (
                <div className="flex flex-col gap-4">
                  <div className="bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Answered: <strong className="text-slate-200">{answeredCount}/{totalQuiz}</strong>
                    </span>
                    <span className="text-emerald-400 font-semibold">
                      Score: {correctCount}/{totalQuiz}
                    </span>
                  </div>

                  {deck.quiz.map((q, qIdx) => {
                    const selected = answers[q.id];
                    const isAnswered = selected !== undefined;
                    return (
                      <div
                        key={q.id}
                        className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3"
                      >
                        <p className="text-sm font-medium text-slate-100">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => {
                            const isCorrect = oIdx === q.correctIndex;
                            const isSelected = oIdx === selected;
                            let cls =
                              'bg-slate-950/70 border-slate-800 hover:border-violet-500/60 text-slate-300';
                            if (isAnswered && isCorrect)
                              cls = 'bg-emerald-500/15 border-emerald-500 text-emerald-300';
                            else if (isAnswered && isSelected && !isCorrect)
                              cls = 'bg-rose-500/15 border-rose-500 text-rose-300';

                            return (
                              <button
                                key={oIdx}
                                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                                className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition cursor-pointer ${cls}`}
                              >
                                <span>{opt}</span>
                                {isAnswered && isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                )}
                                {isAnswered && isSelected && !isCorrect && (
                                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {isAnswered && (
                          <p className="text-xs text-slate-400 bg-slate-950/60 rounded-lg p-2.5 border border-slate-800/80">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'summary' && (
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col gap-3">
                  <h3 className="text-sm font-semibold text-violet-300">Key Takeaways</h3>
                  <ul className="space-y-2.5">
                    {deck.summary.map((item, idx) => (
                      <li key={idx} className="text-sm text-slate-300 flex gap-2.5 leading-relaxed">
                        <span className="text-violet-400 font-bold">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
