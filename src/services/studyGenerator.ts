export interface Flashcard {
  id: string;
  front: string;
  back: string;
  tag: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StudyDeck {
  title: string;
  summary: string[];
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  mode: 'gemini-api' | 'local-nlp';
}

export const SAMPLE_NOTES = `Relational Databases & Indexing
A relational database organizes data into structured tables with rows and primary keys. Foreign keys enforce referential integrity between related tables.
B-Tree indexing speeds up SELECT queries from O(n) full table scans to O(log n) lookups, at the cost of slightly slower INSERT and UPDATE operations and additional disk space.
ACID properties guarantee reliable database transactions: Atomicity ensures all-or-nothing execution, Consistency enforces schema constraints, Isolation prevents concurrent transaction anomalies, and Durability guarantees committed data survives crashes.
Normalization reduces data redundancy by dividing large tables into smaller linked tables (1NF, 2NF, 3NF). Denormalization is sometimes applied intentionally in analytics workloads to optimize read latency.`;

/**
 * Generates structured flashcards, summary bullets, and a multiple-choice quiz.
 * Uses Gemini API when an API key is provided; otherwise runs deterministic local NLP extraction.
 */
export async function generateStudyDeck(
  rawText: string,
  apiKey?: string
): Promise<StudyDeck> {
  const cleaned = rawText.trim();
  if (apiKey && apiKey.trim().length > 10) {
    try {
      const prompt = `Analyze the following study notes and return ONLY valid JSON matching this schema:
{
  "title": "Short descriptive title",
  "summary": ["bullet 1", "bullet 2", "bullet 3"],
  "flashcards": [{"id": "f1", "front": "Question or term", "back": "Concise answer", "tag": "Topic"}],
  "quiz": [{"id": "q1", "question": "Question text", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "Why this is correct"}]
}
Create 5 flashcards and 4 quiz questions. Notes:\n${cleaned.slice(0, 6000)}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          apiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text) as Omit<StudyDeck, 'mode'>;
          if (parsed.flashcards?.length && parsed.quiz?.length) {
            return { ...parsed, mode: 'gemini-api' };
          }
        }
      }
    } catch {
      // Fall through cleanly to local NLP engine
    }
  }

  return generateLocalStudyDeck(cleaned);
}

function generateLocalStudyDeck(text: string): StudyDeck {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const title =
    lines[0] && lines[0].length < 80 ? lines[0].replace(/^#+\s*/, '') : 'Generated Study Deck';

  const sentences = text
    .replace(/\r?\n/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 28);

  const summary = sentences.slice(0, 4);

  // Extract key terms (capitalized phrases or long domain terms)
  const stopWords = new Set([
    'about', 'after', 'their', 'there', 'which', 'these', 'those', 'where', 'while',
    'between', 'through', 'because', 'without', 'sometimes', 'ensures', 'guarantees',
  ]);

  const flashcards: Flashcard[] = sentences.slice(0, 6).map((sentence, idx) => {
    const colonSplit = sentence.split(':');
    if (colonSplit.length >= 2 && colonSplit[0].length < 55) {
      return {
        id: `fc-${idx}`,
        front: `Explain: ${colonSplit[0].trim()}`,
        back: colonSplit.slice(1).join(':').trim(),
        tag: 'Definition',
      };
    }
    const words = sentence.split(/\s+/);
    const subject = words.slice(0, Math.min(4, words.length)).join(' ').replace(/[,.:;]$/, '');
    return {
      id: `fc-${idx}`,
      front: `What is the key role of "${subject}"?`,
      back: sentence,
      tag: 'Core Concept',
    };
  });

  // Build distractor pool from domain words
  const allTerms = Array.from(
    new Set(
      text
        .match(/\b[A-Za-z][A-Za-z0-9-]{4,}\b/g)
        ?.filter((w) => !stopWords.has(w.toLowerCase())) ?? ['Architecture', 'Throughput', 'Latency', 'Schema']
    )
  );

  const quiz: QuizQuestion[] = sentences.slice(0, 5).map((sentence, idx) => {
    const candidates = (sentence.match(/\b[A-Za-z][A-Za-z0-9-]{5,}\b/g) ?? []).filter(
      (w) => !stopWords.has(w.toLowerCase())
    );
    const answer = candidates[Math.min(1, Math.max(0, candidates.length - 1))] ?? 'Integrity';
    const masked = sentence.replace(new RegExp(`\\b${answer}\\b`), '________');

    const distractors = allTerms
      .filter((t) => t.toLowerCase() !== answer.toLowerCase())
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);

    while (distractors.length < 3) {
      distractors.push(['Caching', 'Sharding', 'Replication', 'Serialization'][distractors.length]);
    }

    const options = [answer, ...distractors].sort(() => 0.5 - Math.random());
    const correctIndex = options.indexOf(answer);

    return {
      id: `q-${idx}`,
      question: `Fill in the missing concept: "${masked}"`,
      options,
      correctIndex,
      explanation: `Original context: ${sentence}`,
    };
  });

  return {
    title,
    summary: summary.length ? summary : ['Add more detailed notes to generate richer study insights.'],
    flashcards: flashcards.length
      ? flashcards
      : [
          {
            id: 'fc-default',
            front: 'Main Topic',
            back: text.slice(0, 180) || 'No content provided.',
            tag: 'Overview',
          },
        ],
    quiz,
    mode: 'local-nlp',
  };
}
