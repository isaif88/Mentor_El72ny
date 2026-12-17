'use client';

import { useState } from 'react';
import { Spinner } from '../../components/Spinner.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function CodeVisualizationPage() {
  const [code, setCode] = useState(`function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    
    if (arr[mid] === target) {
      return mid;
    } else if (arr[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  
  return -1;
}`);
  const [input, setInput] = useState('[1, 3, 5, 7, 9, 11, 13, 15]');
  const [target, setTarget] = useState('7');
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [variables, setVariables] = useState({});
  const [executionSteps, setExecutionSteps] = useState([]);

  const runVisualization = () => {
    setIsRunning(true);
    setCurrentStep(0);
    
    const steps = [
      { step: 1, left: 0, right: 7, mid: 3, arrMid: 7, target: 7, comparison: 'arr[3] == 7', result: 'found' },
    ];
    
    setExecutionSteps(steps);
    setVariables({ left: 0, right: 7, mid: 3, arrMid: 7, target: 7 });
    
    setTimeout(() => {
      setIsRunning(false);
    }, 1000);
  };

  const nextStep = () => {
    if (currentStep < executionSteps.length - 1) {
      setCurrentStep(currentStep + 1);
      const step = executionSteps[currentStep + 1];
      setVariables(step);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      const step = executionSteps[currentStep - 1];
      setVariables(step);
    }
  };

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Code Visualization
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Visualize your code execution step by step
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Code Input
            </h2>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full h-64 p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface resize-none mb-4"
              placeholder="Enter your code here..."
            />
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Input Array
                </label>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="w-full p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface"
                  placeholder="[1, 2, 3, 4, 5]"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Target
                </label>
                <input
                  type="text"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="w-full p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-code text-code-sm text-light-on-surface dark:text-dark-on-surface"
                  placeholder="7"
                />
              </div>
            </div>
            <button
              onClick={runVisualization}
              disabled={isRunning}
              className="w-full px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors disabled:opacity-50"
            >
              {isRunning ? <Spinner size="sm" /> : 'Run Visualization'}
            </button>
          </div>

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Execution Visualization
            </h2>

            {executionSteps.length > 0 ? (
              <>
                <div className="mb-4 p-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
                    Step {currentStep + 1} of {executionSteps.length}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">left:</span>
                      <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface ml-1">{variables.left}</span>
                    </div>
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">right:</span>
                      <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface ml-1">{variables.right}</span>
                    </div>
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">mid:</span>
                      <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface ml-1">{variables.mid}</span>
                    </div>
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">arr[mid]:</span>
                      <span className="font-code text-code-sm text-light-on-surface dark:text-dark-on-surface ml-1">{variables.arrMid}</span>
                    </div>
                  </div>
                  <div className="mt-2 p-2 bg-light-primary-container dark:bg-dark-primary-container rounded text-sm">
                    <span className="font-label text-label-sm text-light-on-primary-container dark:text-dark-on-primary-container">
                      {variables.comparison} → {variables.result}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={prevStep}
                    disabled={currentStep === 0}
                    className="flex-1 px-4 py-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={nextStep}
                    disabled={currentStep === executionSteps.length - 1}
                    className="flex-1 px-4 py-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </>
            ) : (
              <div className="p-8 text-center">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Click "Run Visualization" to see the execution steps
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </RouteGuard>
  );
}
