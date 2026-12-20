'use client';

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function ReassessmentPage() {
  const { user } = useAuth();
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});

  const questions = [
    {
      id: 1,
      type: 'multiple-choice',
      question: 'What is the time complexity of Dijkstra algorithm with a priority queue?',
      options: ['O(V²)', 'O(E log V)', 'O(V + E log V)', 'O(V log V)'],
      correct: 2,
    },
    {
      id: 2,
      type: 'code-review',
      question: 'Review this code for potential bugs:',
      code: `function quickSort(arr) {
  if (arr.length <= 1) return arr;
  const pivot = arr[0];
  const left = arr.slice(1).filter(x => x < pivot);
  const right = arr.slice(1).filter(x => x >= pivot);
  return [...quickSort(left), pivot, ...quickSort(right)];
}`,
      options: ['No bugs', 'Worst-case O(n²) & stack overflow on sorted arrays', 'Uses extra memory only', 'Modifies original array'],
      correct: 1,
    },
    {
      id: 3,
      type: 'scenario',
      question: 'A learner is stuck on a DP problem. They understand the recurrence relation but cannot implement it. What hint would you give?',
      options: [
        'Give them the full solution',
        'Explain how to think about the base case',
        'Tell them to try another problem',
        'Share a similar solved problem',
      ],
      correct: 1,
    },
  ];

  const startReassessment = () => {
    setLoading(true);
    setTimeout(() => {
      setStarted(true);
      setLoading(false);
    }, 1000);
  };

  const handleAnswer = (questionId, answer) => {
    setAnswers({ ...answers, [questionId]: answer });
  };

  const submitReassessment = () => {
    setLoading(true);
    setTimeout(() => {
      alert('Reassessment submitted. You will be notified of the results.');
      setLoading(false);
    }, 1000);
  };

  if (!started) {
    return (
      <RouteGuard allowedRoles={['MENTOR']}>
        <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
          <div className="mb-8">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Mentor Reassessment
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Complete this reassessment to continue mentoring
            </p>
          </div>

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant mb-6">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Reassessment Requirements
            </h2>
            <ul className="space-y-2 mb-6">
              <li className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                • Algorithm and Data Structure questions
              </li>
              <li className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                • Code Review scenarios
              </li>
              <li className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                • Mentorship and explanation scenarios
              </li>
            </ul>

            <Button onClick={startReassessment} disabled={loading}>
              {loading ? 'Starting...' : 'Start Reassessment'}
            </Button>
          </div>
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['MENTOR']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Mentor Reassessment
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Question {questionIndex + 1} of {questions.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-light-warning dark:text-dark-warning text-[20px]">
              videocam
            </span>
            <span className="material-symbols-outlined text-light-warning dark:text-dark-warning text-[20px]">
              screen_share
            </span>
          </div>
        </div>

        <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant mb-6">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
            {questions[questionIndex].question}
          </h2>

          {questions[questionIndex].type === 'code-review' && (
            <pre className="mb-4 p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface overflow-x-auto">
              {questions[questionIndex].code}
            </pre>
          )}

          <div className="space-y-2">
            {questions[questionIndex].options.map((option, index) => (
              <label
                key={index}
                className="flex items-center gap-2 p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-light-primary dark:hover:border-dark-primary"
              >
                <input
                  type="radio"
                  name={`q${questions[questionIndex].id}`}
                  value={index}
                  checked={answers[questions[questionIndex].id] === index}
                  onChange={() => handleAnswer(questions[questionIndex].id, index)}
                  className="w-4 h-4"
                />
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {option}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-4">
          {questionIndex < questions.length - 1 ? (
            <Button onClick={() => setQuestionIndex(questionIndex + 1)}>
              Next Question
            </Button>
          ) : (
            <Button onClick={submitReassessment} disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Reassessment'}
            </Button>
          )}
          <Button variant="outline" onClick={() => setQuestionIndex(Math.max(0, questionIndex - 1))}>
            Previous
          </Button>
        </div>
      </div>
    </RouteGuard>
  );
}
