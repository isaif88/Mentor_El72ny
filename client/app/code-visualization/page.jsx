'use client';

import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

function parseSortedArray(rawInput) {
  const cleaned = rawInput.trim().replace(/^\[|\]$/g, '');
  if (!cleaned) {
    return { error: 'Enter at least one number in the input array.' };
  }
  const parts = cleaned.split(',').map((item) => item.trim());
  const numbers = parts.map((p) => Number(p));
  if (parts.some((p) => p === '') || numbers.some((n) => !Number.isFinite(n))) {
    return { error: 'Input array must contain comma-separated numbers (e.g. [1, 3, 5, 7]).' };
  }
  for (let i = 1; i < numbers.length; i += 1) {
    if (numbers[i] < numbers[i - 1]) {
      return { error: 'Binary Search requires the input array to be sorted in ascending order.' };
    }
  }
  return { numbers };
}

function simulateBinarySearch(arr, targetNum) {
  const steps = [];
  let left = 0;
  let right = arr.length - 1;
  let stepNum = 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const arrMid = arr[mid];

    if (arrMid === targetNum) {
      steps.push({
        step: stepNum,
        left,
        right,
        mid,
        arrMid,
        target: targetNum,
        comparison: `arr[${mid}] (${arrMid}) == ${targetNum}`,
        result: `Found at index ${mid}`,
      });
      return steps;
    }

    if (arrMid < targetNum) {
      steps.push({
        step: stepNum,
        left,
        right,
        mid,
        arrMid,
        target: targetNum,
        comparison: `arr[${mid}] (${arrMid}) < ${targetNum}`,
        result: `Move left -> ${mid + 1}`,
      });
      left = mid + 1;
    } else {
      steps.push({
        step: stepNum,
        left,
        right,
        mid,
        arrMid,
        target: targetNum,
        comparison: `arr[${mid}] (${arrMid}) > ${targetNum}`,
        result: `Move right -> ${mid - 1}`,
      });
      right = mid - 1;
    }
    stepNum += 1;
  }

  steps.push({
    step: stepNum,
    left,
    right,
    mid: '-',
    arrMid: '-',
    target: targetNum,
    comparison: `left (${left}) > right (${right})`,
    result: 'Target not found (-1)',
  });

  return steps;
}

export default function CodeVisualizationPage() {
  const [code] = useState(`function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);

    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }

  return -1;
}`);
  const [input, setInput] = useState('[1, 3, 5, 7, 9, 11, 13, 15]');
  const [target, setTarget] = useState('7');
  const [arraySnapshot, setArraySnapshot] = useState([1, 3, 5, 7, 9, 11, 13, 15]);
  const [simError, setSimError] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [executionSteps, setExecutionSteps] = useState([]);

  const runVisualization = () => {
    setSimError(null);

    const parsed = parseSortedArray(input);
    if (parsed.error) {
      setSimError(parsed.error);
      setExecutionSteps([]);
      return;
    }

    const targetNum = Number(target.trim());
    if (target.trim() === '' || !Number.isFinite(targetNum)) {
      setSimError('Target must be a valid number.');
      setExecutionSteps([]);
      return;
    }

    const steps = simulateBinarySearch(parsed.numbers, targetNum);
    setArraySnapshot(parsed.numbers);
    setExecutionSteps(steps);
    setCurrentStep(0);
  };

  const activeStep = executionSteps[currentStep] || null;

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section animate-fade-up">
        <div className="mb-8">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
            Binary Search Simulator
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1 mb-2">
            Algorithm Visualization
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Deterministic step-by-step Binary Search tracer on your sorted array and target (no unsafe code execution).
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Reference Algorithm
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-code text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                O(log n) · Read-only
              </span>
            </div>
            <pre className="w-full p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface overflow-x-auto mb-4">
              <code>{code}</code>
            </pre>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Sorted Input Array
                </label>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface"
                  placeholder="[1, 2, 3, 4, 5]"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Target Number
                </label>
                <input
                  type="text"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface"
                  placeholder="7"
                />
              </div>
            </div>

            {simError && (
              <div className="mb-4 p-3 rounded-xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-sm">
                {simError}
              </div>
            )}

            <Button onClick={runVisualization} className="w-full">
              Run Binary Search Trace
            </Button>
          </div>

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
                Execution Visualization
              </h2>

              {activeStep ? (
                <>
                  <div className="flex flex-wrap gap-2 mb-5">
                    {arraySnapshot.map((val, idx) => {
                      const isMid = activeStep.mid === idx;
                      const inRange =
                        typeof activeStep.left === 'number' &&
                        typeof activeStep.right === 'number' &&
                        idx >= activeStep.left &&
                        idx <= activeStep.right;

                      return (
                        <div
                          key={`${idx}-${val}`}
                          className={`min-w-[44px] px-2.5 py-2 rounded-xl border text-center transition-all ${
                            isMid
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary scale-105 font-bold'
                              : inRange
                              ? 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                              : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-45'
                          }`}
                        >
                          <div className="font-code text-code-sm">{val}</div>
                          <div className="font-code text-[10px] opacity-75">[{idx}]</div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mb-4 p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
                      Step {currentStep + 1} of {executionSteps.length}
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">left:</span>
                        <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface ml-1">{activeStep.left}</span>
                      </div>
                      <div>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">right:</span>
                        <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface ml-1">{activeStep.right}</span>
                      </div>
                      <div>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">mid:</span>
                        <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface ml-1">{activeStep.mid}</span>
                      </div>
                      <div>
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">arr[mid]:</span>
                        <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface ml-1">{activeStep.arrMid}</span>
                      </div>
                    </div>
                    <div className="mt-3 p-2.5 bg-light-primary-container dark:bg-dark-primary-container rounded-lg text-sm">
                      <span className="font-label text-label-sm text-light-on-primary-container dark:text-dark-on-primary-container">
                        {activeStep.comparison} → {activeStep.result}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center">
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Enter a sorted array and target, then click &quot;Run Binary Search Trace&quot;.
                  </p>
                </div>
              )}
            </div>

            {activeStep && (
              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
                  disabled={currentStep === 0}
                  className="flex-1"
                >
                  Previous
                </Button>
                <Button
                  onClick={() => setCurrentStep((s) => Math.min(executionSteps.length - 1, s + 1))}
                  disabled={currentStep === executionSteps.length - 1}
                  className="flex-1"
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </RouteGuard>
  );
}
