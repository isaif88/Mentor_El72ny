'use client';

import { useState, useEffect } from 'react';
import { api, ApiError } from '../../lib/api';
import { Spinner } from '../../components/Spinner.jsx';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';

export default function HelpPage() {
  const [activeCategory, setActiveCategory] = useState('getting-started');
  const [categories, setCategories] = useState([]);
  const [helpContent, setHelpContent] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchHelpContent();
  }, [activeCategory]);

  const fetchHelpContent = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/help');
      setCategories(response.categories || []);
      setHelpContent(response.content || {});
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError({ message: 'Failed to fetch help content' });
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
        <div className="max-w-7xl mx-auto px-gutter-lg py-section">
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        </div>
      </RouteGuard>
    );
  }

  if (error) {
    return (
      <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
        <div className="max-w-7xl mx-auto px-gutter-lg py-section">
          <ErrorMessage error={error} />
        </div>
      </RouteGuard>
    );
  }

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR', 'ADMIN']}>
      <div className="max-w-7xl mx-auto px-gutter-lg py-section">
        <div className="mb-8">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mb-2">
            Help
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Get help with using the platform
          </p>
        </div>

        {categories.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1">
              <div className="flex flex-col gap-2">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setActiveCategory(category.id)}
                    className={`px-4 py-3 rounded-lg font-label text-label-md text-left transition-colors ${
                      activeCategory === category.id
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="space-y-4">
                {helpContent[activeCategory]?.map((item, index) => (
                  <div key={index} className="p-6 bg-light-surface dark:bg-dark-surface rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
                    <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mb-3">
                      {item.question}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            title="Help content not available"
            description="Help documentation is coming soon."
          />
        )}
      </div>
    </RouteGuard>
  );
}
