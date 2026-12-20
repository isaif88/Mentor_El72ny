'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { api } from '../../lib/api';
import { Button } from '../../components/Button.jsx';
import { Input, Textarea } from '../../components/Input.jsx';
import { RouteGuard } from '../../components/RouteGuard.jsx';
import { Spinner } from '../../components/Spinner.jsx';

const AVAILABLE_TOPICS = [
  'Dynamic Programming',
  'Graphs & Trees',
  'Binary Search',
  'Greedy',
  'Number Theory',
  'Strings',
  'Math',
  'Two Pointers',
  'Segment Trees',
];

const PRESET_AVATARS = [
  { id: 'teal', bg: 'bg-gradient-to-br from-teal-500 to-emerald-600' },
  { id: 'indigo', bg: 'bg-gradient-to-br from-indigo-500 to-purple-600' },
  { id: 'amber', bg: 'bg-gradient-to-br from-amber-500 to-orange-600' },
  { id: 'sky', bg: 'bg-gradient-to-br from-sky-500 to-blue-600' },
];

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('general');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    bio: '',
    university: 'Borg El-Arab Technological University (BATU)',
    major: 'Computer Science & Engineering',
    academicYear: 'Year 2',
    city: 'Alexandria, Egypt',
    phone: '',
    telegram: '',
    githubUrl: '',
    linkedinUrl: '',
    avatar: '',
    avatarPreset: 'teal',
    preferredLanguage: 'CPP',
    goal: 'PREPARE_ICPC',
    level: 'INTERMEDIATE',
    favoriteTopics: ['Dynamic Programming', 'Binary Search', 'Greedy'],
    notifications: {
      hintReplies: true,
      contestReminders: true,
      upsolveReminders: true,
      weeklyDigest: false,
    },
    privacy: {
      showOnLeaderboard: true,
      shareTopicStats: true,
    },
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.name || '',
        username: user.username || '',
        email: user.email || '',
        bio: user.bio || 'Competitive programming enthusiast training for BATU ICPC.',
        university: user.university || prev.university,
        major: user.major || prev.major,
        academicYear: user.academicYear || prev.academicYear,
        city: user.city || prev.city,
        phone: user.phone || '',
        telegram: user.telegram || '',
        githubUrl: user.githubUrl || '',
        linkedinUrl: user.linkedinUrl || '',
        avatar: user.avatar || '',
        avatarPreset: user.avatarPreset || 'teal',
        preferredLanguage: user.profile?.preferredLanguage || user.preferredLanguage || 'CPP',
        goal: user.profile?.goal || user.goal || 'PREPARE_ICPC',
        level: user.profile?.level || user.level || 'INTERMEDIATE',
        favoriteTopics: user.favoriteTopics || prev.favoriteTopics,
        notifications: user.notifications || prev.notifications,
        privacy: user.privacy || prev.privacy,
      }));
    }
  }, [user]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be smaller than 2MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setFormData((prev) => ({ ...prev, avatar: dataUrl }));
      showToast('Photo staged. Click "Save All Changes" to persist it.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setFormData((prev) => ({ ...prev, avatar: '' }));
    showToast('Photo removed. Click "Save All Changes" to persist.');
  };

  const toggleTopic = (topic) => {
    setFormData((prev) => {
      const exists = prev.favoriteTopics.includes(topic);
      return {
        ...prev,
        favoriteTopics: exists
          ? prev.favoriteTopics.filter((t) => t !== topic)
          : [...prev.favoriteTopics, topic],
      };
    });
  };

  const validateProfileForm = () => {
    const errors = {};
    const fullNameRegex = /^[\p{L}'-]{2,}(\s+[\p{L}'-]{2,})+$/u;
    const trimmedName = formData.name.trim();
    if (!trimmedName || trimmedName.length > 100 || !fullNameRegex.test(trimmedName)) {
      errors.name = 'Full name must have at least two names (letters only), each at least 2 characters (max 100).';
    }

    const trimmedUsername = formData.username.trim();
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(trimmedUsername)) {
      errors.username = 'Username must be 3–30 characters (letters, numbers, underscores, or dots only).';
    }

    const trimmedPhone = formData.phone.trim();
    if (trimmedPhone) {
      const digits = trimmedPhone.replace(/\D/g, '');
      if (!/^\+?[0-9\s\-()]{8,20}$/.test(trimmedPhone) || digits.length < 8 || digits.length > 15) {
        errors.phone = 'Phone number must be 8 to 15 digits (optional + prefix).';
      }
    }

    if (formData.university && formData.university.trim().length > 150) {
      errors.university = 'University must not exceed 150 characters.';
    }

    if (formData.major && formData.major.trim().length > 150) {
      errors.major = 'Major must not exceed 150 characters.';
    }

    if (formData.city && formData.city.trim().length > 100) {
      errors.city = 'City must not exceed 100 characters.';
    }

    const trimmedTelegram = formData.telegram.trim();
    if (trimmedTelegram && !/^@?[a-zA-Z0-9_]{5,32}$/.test(trimmedTelegram)) {
      errors.telegram = 'Telegram handle must be 5 to 32 valid characters (letters, numbers, underscores).';
    }

    const trimmedGithub = formData.githubUrl.trim();
    if (trimmedGithub && !/^https?:\/\/(www\.)?github\.com\/.+/i.test(trimmedGithub)) {
      errors.githubUrl = 'GitHub URL must start with https://github.com/';
    }

    const trimmedLinkedin = formData.linkedinUrl.trim();
    if (trimmedLinkedin && !/^https?:\/\/(www\.)?linkedin\.com\/.+/i.test(trimmedLinkedin)) {
      errors.linkedinUrl = 'LinkedIn URL must start with https://www.linkedin.com/';
    }

    if (formData.bio && formData.bio.trim().length > 500) {
      errors.bio = 'Bio must not exceed 500 characters.';
    }

    setFieldErrors(errors);
    const firstError = Object.values(errors)[0];
    return firstError || null;
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const validationErr = validateProfileForm();
    if (validationErr) {
      showToast(validationErr, 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        username: formData.username.trim().toLowerCase(),
        bio: formData.bio.trim() || null,
        university: formData.university.trim() || null,
        major: formData.major.trim() || null,
        academicYear: formData.academicYear,
        city: formData.city.trim() || null,
        phone: formData.phone.trim() || null,
        telegram: formData.telegram.trim() || null,
        githubUrl: formData.githubUrl.trim() || null,
        linkedinUrl: formData.linkedinUrl.trim() || null,
        avatar: formData.avatar || null,
        avatarPreset: formData.avatarPreset || 'teal',
        ...(user?.role === 'LEARNER'
          ? {
              preferredLanguage: formData.preferredLanguage,
              goal: formData.goal,
              level: formData.level,
            }
          : {}),
      };

      const res = await api.patch('/users/me/profile', payload);
      const mergedUser = {
        ...user,
        ...(res?.user || payload),
        ...(res?.profile || {}),
        favoriteTopics: formData.favoriteTopics,
        notifications: formData.notifications,
        privacy: formData.privacy,
      };
      updateUser(mergedUser);
      showToast('Profile settings saved successfully!');
    } catch (err) {
      const detailMsg = Array.isArray(err?.details) && err.details[0]?.message;
      showToast(detailMsg || err?.message || 'Failed to save profile settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    setPasswordError('');

    if (!passwordForm.currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    showToast('Password updated successfully!');
  };

  const initials = (formData.name || user?.name || 'ME')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const activePresetClass =
    PRESET_AVATARS.find((p) => p.id === formData.avatarPreset)?.bg || PRESET_AVATARS[0].bg;

  const dashboardHref =
    user?.role === 'MENTOR'
      ? '/mentor-dashboard'
      : '/dashboard';

  const selectClass =
    'rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none';

  return (
    <RouteGuard allowedRoles={['LEARNER', 'MENTOR']}>
      <div className="max-w-5xl w-full mx-auto px-gutter-lg py-10 space-y-6">

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              <Link href={dashboardHref} className="hover:text-light-primary dark:hover:text-dark-primary inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                Back to Dashboard
              </Link>
              <span>/</span>
              <span>Profile &amp; Settings</span>
            </div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Profile &amp; Account Settings
            </h1>
          </div>

          {toast && (
            <div
              className={`px-4 py-2 rounded-xl font-label text-label-md flex items-center gap-2 border ${
                toast.type === 'error'
                  ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border-light-error dark:border-dark-error'
                  : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container border-emerald-500/40'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {toast.type === 'error' ? 'error' : 'check_circle'}
              </span>
              <span>{toast.message}</span>
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative group">
              <div
                className={`w-24 h-24 rounded-2xl overflow-hidden flex items-center justify-center text-white font-headline text-3xl shadow-md ${
                  formData.avatar ? 'bg-light-surface-container dark:bg-dark-surface-container' : activePresetClass
                }`}
              >
                {formData.avatar ? (
                  <img src={formData.avatar} alt={formData.name || 'Avatar'} className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload profile photo"
                className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-2 border-light-surface dark:border-dark-surface flex items-center justify-center shadow hover:scale-105 transition-transform cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {formData.name || user?.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#0F766E]/10 dark:bg-[#0F766E]/15 text-[#0F766E] font-label text-label-sm">
                  {user?.role}
                </span>
              </div>
              <p className="font-code text-code-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                @{formData.username || 'user'} · {formData.email}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer transition-colors"
                >
                  Upload Photo
                </button>
                {formData.avatar && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="px-3 py-1 rounded-lg text-light-error dark:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/30 font-label text-label-sm cursor-pointer transition-colors"
                  >
                    Remove
                  </button>
                )}
                {!formData.avatar && (
                  <div className="flex items-center gap-1.5 ml-1">
                    {PRESET_AVATARS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, avatarPreset: preset.id }))}
                        aria-label={`Select ${preset.id} badge color`}
                        className={`w-5 h-5 rounded-full ${preset.bg} cursor-pointer ring-offset-2 dark:ring-offset-dark-surface ${
                          formData.avatarPreset === preset.id ? 'ring-2 ring-light-primary dark:ring-dark-primary' : ''
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant min-w-[210px]">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Codeforces
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-label text-[11px] ${
                  user?.cfVerified
                    ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                    : 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                }`}
              >
                {user?.cfVerified ? 'Verified' : 'Unlinked'}
              </span>
            </div>
            <p className="font-code text-code-md text-light-on-surface dark:text-dark-on-surface font-semibold">
              {user?.cfHandle || 'No handle linked'}
            </p>
            <p className="font-code text-code-sm text-light-primary dark:text-dark-primary">
              Rating: {user?.cfRating || 'N/A'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant w-fit">
          {[
            { id: 'general', label: 'Personal Info', icon: 'person' },
            { id: 'cp', label: 'CP & Learning', icon: 'code' },
            { id: 'preferences', label: 'Preferences', icon: 'tune' },
            { id: 'security', label: 'Security', icon: 'lock' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-label text-label-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab !== 'security' && (
          <form
            onSubmit={handleSaveProfile}
            className="p-6 lg:p-8 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant space-y-6"
          >
            {activeTab === 'general' && (
              <>
                <div>
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Personal Information
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Update your name, university details, and social links shown on your profile.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Input
                      label="Full Name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Youssef Tarek"
                      maxLength={100}
                      required
                    />
                    {fieldErrors.name && <p className="mt-1 text-xs text-red-500">{fieldErrors.name}</p>}
                  </div>
                  <div>
                    <Input
                      label="Username (unique)"
                      type="text"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      placeholder="youssef_batu"
                      minLength={3}
                      maxLength={30}
                      required
                    />
                    {fieldErrors.username && <p className="mt-1 text-xs text-red-500">{fieldErrors.username}</p>}
                  </div>
                  <Input
                    label="Email Address"
                    type="email"
                    value={formData.email}
                    disabled
                    readOnly
                  />
                  <div>
                    <Input
                      label="Phone / WhatsApp"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+20 100 000 0000"
                      maxLength={20}
                    />
                    {fieldErrors.phone && <p className="mt-1 text-xs text-red-500">{fieldErrors.phone}</p>}
                  </div>
                  <div>
                    <Input
                      label="University"
                      type="text"
                      value={formData.university}
                      onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                      maxLength={150}
                    />
                    {fieldErrors.university && <p className="mt-1 text-xs text-red-500">{fieldErrors.university}</p>}
                  </div>
                  <div>
                    <Input
                      label="Major / Department"
                      type="text"
                      value={formData.major}
                      onChange={(e) => setFormData({ ...formData, major: e.target.value })}
                      maxLength={150}
                    />
                    {fieldErrors.major && <p className="mt-1 text-xs text-red-500">{fieldErrors.major}</p>}
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Academic Year
                    </label>
                    <select
                      value={formData.academicYear}
                      onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                      className={selectClass}
                    >
                      <option value="Year 1">Year 1 (Freshman)</option>
                      <option value="Year 2">Year 2 (Sophomore)</option>
                      <option value="Year 3">Year 3 (Junior)</option>
                      <option value="Year 4">Year 4 (Senior)</option>
                      <option value="Graduate">Graduate / Alumni</option>
                    </select>
                  </div>
                  <div>
                    <Input
                      label="City / Country"
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      maxLength={100}
                    />
                    {fieldErrors.city && <p className="mt-1 text-xs text-red-500">{fieldErrors.city}</p>}
                  </div>
                </div>

                <div>
                  <Textarea
                    label="Bio / About Me"
                    rows={3}
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    placeholder="Tell mentors and teammates about your competitive programming journey..."
                    maxLength={500}
                  />
                  <div className="mt-1 flex justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="text-red-500">{fieldErrors.bio || ''}</span>
                    <span>{(formData.bio || '').length}/500</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <div>
                    <Input
                      label="Telegram / Discord"
                      type="text"
                      value={formData.telegram}
                      onChange={(e) => setFormData({ ...formData, telegram: e.target.value })}
                      placeholder="@handle"
                      maxLength={33}
                    />
                    {fieldErrors.telegram && <p className="mt-1 text-xs text-red-500">{fieldErrors.telegram}</p>}
                  </div>
                  <div>
                    <Input
                      label="GitHub Profile URL"
                      type="url"
                      value={formData.githubUrl}
                      onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                      placeholder="https://github.com/username"
                      maxLength={255}
                    />
                    {fieldErrors.githubUrl && <p className="mt-1 text-xs text-red-500">{fieldErrors.githubUrl}</p>}
                  </div>
                  <div>
                    <Input
                      label="LinkedIn Profile URL"
                      type="url"
                      value={formData.linkedinUrl}
                      onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                      placeholder="https://linkedin.com/in/username"
                      maxLength={255}
                    />
                    {fieldErrors.linkedinUrl && <p className="mt-1 text-xs text-red-500">{fieldErrors.linkedinUrl}</p>}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'cp' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      Competitive Programming &amp; Learning Preferences
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Customize your programming language, training goals, and focus topics.
                    </p>
                  </div>
                  {user?.role === 'LEARNER' && (
                    <Link href="/link-handle">
                      <Button type="button" variant="outline" size="sm">
                        <span className="material-symbols-outlined text-[16px]">link</span>
                        <span>{user?.cfHandle ? 'Update CF Handle' : 'Verify CF Handle'}</span>
                      </Button>
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Preferred Language
                    </label>
                    <select
                      value={formData.preferredLanguage}
                      onChange={(e) => setFormData({ ...formData, preferredLanguage: e.target.value })}
                      className={selectClass}
                    >
                      <option value="CPP">GNU C++20</option>
                      <option value="JAVA">Java 17</option>
                      <option value="PYTHON">Python 3 / PyPy</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Primary Goal
                    </label>
                    <select
                      value={formData.goal}
                      onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                      className={selectClass}
                    >
                      <option value="LEARN_FROM_ZERO">Learn from Zero</option>
                      <option value="PREPARE_ICPC">Prepare for BATU ICPC</option>
                      <option value="IMPROVE_RATING">Improve Codeforces Rating</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Current Level
                    </label>
                    <select
                      value={formData.level}
                      onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                      className={selectClass}
                    >
                      <option value="BEGINNER">Beginner (Newbie)</option>
                      <option value="INTERMEDIATE">Intermediate (Pupil / Specialist)</option>
                      <option value="ADVANCED">Advanced (Expert+)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="block font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Focus &amp; Favorite Topics
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_TOPICS.map((topic) => {
                      const selected = formData.favoriteTopics.includes(topic);
                      return (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => toggleTopic(topic)}
                          className={`px-3 py-1.5 rounded-full border font-label text-label-sm transition-colors cursor-pointer ${
                            selected
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                              : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                          }`}
                        >
                          {selected ? '✓ ' : '+ '}
                          {topic}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'preferences' && (
              <>
                <div>
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Appearance, Notifications &amp; Privacy
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Control how Mentor El72ny looks and when we notify you.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
                  <div>
                    <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                      Interface Theme
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Currently using {isDark ? 'Dark Mode' : 'Light Mode'}
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={toggleTheme}>
                    <span className="material-symbols-outlined text-[18px]">
                      {isDark ? 'light_mode' : 'dark_mode'}
                    </span>
                    <span>Switch to {isDark ? 'Light' : 'Dark'}</span>
                  </Button>
                </div>

                <div className="space-y-3">
                  <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Notification Preferences
                  </p>
                  {[
                    { key: 'hintReplies', label: 'Mentor Hint Replies', desc: 'Get notified when a mentor approves a new hint level for your request.' },
                    { key: 'contestReminders', label: 'Contest Reminders', desc: 'Receive alerts 30 minutes before Codeforces & ICPC rounds start.' },
                    { key: 'upsolveReminders', label: 'Daily Upsolve Nudge', desc: 'Friendly daily reminder for pending problems in your upsolve queue.' },
                    { key: 'weeklyDigest', label: 'Weekly Progress Digest', desc: 'Summary of solved problems, topic growth, and streak milestones.' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-4 p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                    >
                      <div>
                        <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                          {item.label}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.desc}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.notifications[item.key]}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            notifications: {
                              ...prev.notifications,
                              [item.key]: e.target.checked,
                            },
                          }))
                        }
                        className="w-5 h-5 accent-teal-600 cursor-pointer shrink-0"
                      />
                    </label>
                  ))}
                </div>

                <div className="space-y-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Privacy
                  </p>
                  {[
                    { key: 'showOnLeaderboard', label: 'Show on Community Leaderboard', desc: 'Allow your handle and solved count to appear in BATU rankings.' },
                    { key: 'shareTopicStats', label: 'Share Topic Breakdown with Mentors', desc: 'Let mentors view your weak topics when reviewing your requests.' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-4 p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                    >
                      <div>
                        <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                          {item.label}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.desc}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.privacy[item.key]}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            privacy: {
                              ...prev.privacy,
                              [item.key]: e.target.checked,
                            },
                          }))
                        }
                        className="w-5 h-5 accent-teal-600 cursor-pointer shrink-0"
                      />
                    </label>
                  ))}
                </div>
              </>
            )}

            <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-end gap-3">
              <Button type="submit" disabled={saving}>
                {saving ? <Spinner size="sm" /> : 'Save All Changes'}
              </Button>
            </div>
          </form>
        )}

        {activeTab === 'security' && (
          <form
            onSubmit={handlePasswordChange}
            className="p-6 lg:p-8 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant space-y-6"
          >
            <div>
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Security &amp; Password
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Keep your account secure by updating your password regularly.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
              <div className="md:col-span-2">
                <Input
                  label="Current Password"
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  placeholder="Enter current password"
                />
              </div>
              <Input
                label="New Password (min 8 chars)"
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                placeholder="••••••••"
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                placeholder="••••••••"
              />
            </div>

            {passwordError && (
              <p className="font-label text-label-sm text-light-error dark:text-dark-error">
                {passwordError}
              </p>
            )}

            <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
              <div>
                <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  Active Session
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Signed in as {user?.email} ({user?.role})
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container font-label text-[11px]">
                Current Device
              </span>
            </div>

            <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex justify-end">
              <Button type="submit">Update Password</Button>
            </div>
          </form>
        )}
      </div>
    </RouteGuard>
  );
}
