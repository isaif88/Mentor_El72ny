'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/Button.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function AssessmentPage() {
  const { user } = useAuth();
  const [started, setStarted] = useState(false);
  const [cameraPermission, setCameraPermission] = useState(false);
  const [screenPermission, setScreenPermission] = useState(false);
  const [loading, setLoading] = useState(false);

  const startAssessment = async () => {
    setLoading(true);
    try {
      // Request camera permission
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(track => track.stop());
        setCameraPermission(true);
      } catch (err) {
        // Camera permission not granted - continue anyway
      }

      // Request screen permission
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        stream.getTracks().forEach(track => track.stop());
        setScreenPermission(true);
      } catch (err) {
        // Screen permission not granted - continue anyway
      }

      setStarted(true);
    } catch (err) {
      // Error starting assessment - continue anyway
    } finally {
      setLoading(false);
    }
  };

  if (!started) {
    return (
      <RouteGuard allowedRoles={['LEARNER']}>
        <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
          <div className="mb-8">
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Mentor Assessment
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Complete this assessment to become a verified mentor
            </p>
          </div>

          <div className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant mb-6">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-4">
              Assessment Requirements
            </h2>
            <ul className="space-y-2 mb-6">
              <li className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                • Camera permission required for proctoring
              </li>
              <li className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                • Screen recording during the exam
              </li>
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

            <div className="flex items-center gap-4 mb-4">
              <div className={`flex items-center gap-2 ${cameraPermission ? 'text-light-success dark:text-dark-success' : 'text-light-error dark:text-dark-error'}`}>
                <span className="material-symbols-outlined text-[20px]">
                  {cameraPermission ? 'check_circle' : 'cancel'}
                </span>
                <span className="font-label text-label-sm">Camera</span>
              </div>
              <div className={`flex items-center gap-2 ${screenPermission ? 'text-light-success dark:text-dark-success' : 'text-light-error dark:text-dark-error'}`}>
                <span className="material-symbols-outlined text-[20px]">
                  {screenPermission ? 'check_circle' : 'cancel'}
                </span>
                <span className="font-label text-label-sm">Screen</span>
              </div>
            </div>

            <Button onClick={startAssessment} disabled={loading}>
              {loading ? 'Starting...' : 'Start Assessment'}
            </Button>
          </div>
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['LEARNER']}>
      <div className="max-w-screen-2xl mx-auto px-gutter-lg py-section">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
              Mentor Assessment
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Complete all questions to submit your assessment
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
            Question 1 of 5
          </h2>
          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mb-4">
            What is the time complexity of binary search?
          </p>
          <div className="space-y-2">
            <label className="flex items-center gap-2 p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-light-primary dark:hover:border-dark-primary">
              <input type="radio" name="q1" className="w-4 h-4" />
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">O(n)</span>
            </label>
            <label className="flex items-center gap-2 p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-light-primary dark:hover:border-dark-primary">
              <input type="radio" name="q1" className="w-4 h-4" />
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">O(log n)</span>
            </label>
            <label className="flex items-center gap-2 p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-light-primary dark:hover:border-dark-primary">
              <input type="radio" name="q1" className="w-4 h-4" />
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">O(n log n)</span>
            </label>
            <label className="flex items-center gap-2 p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:border-light-primary dark:hover:border-dark-primary">
              <input type="radio" name="q1" className="w-4 h-4" />
              <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">O(n²)</span>
            </label>
          </div>
        </div>

        <div className="flex gap-4">
          <Button>Next Question</Button>
          <Button variant="outline">Submit Assessment</Button>
        </div>
      </div>
    </RouteGuard>
  );
}
