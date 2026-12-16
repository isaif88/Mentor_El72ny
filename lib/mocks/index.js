import { ApiError } from '../api';

const mockUsers = new Map();
const mockHelpRequests = new Map();
const mockHints = new Map();
let mockRequestIdCounter = 3;
let contestModeEnabled = false;

let currentUser = null;

// Initialize demo accounts
const demoAccounts = [
  { id: 'demo-learner-1', email: 'learner@test.com', password: 'password123', name: 'Youssef Tarek', cfHandle: 'youssef_batu', cfVerified: true, cfRating: 980, role: 'LEARNER' },
  { id: 'demo-mentor-1', email: 'mentor@test.com', password: 'password123', name: 'Omar El-Sayed', cfHandle: 'omar_batu', cfVerified: true, cfRating: 1742, role: 'MENTOR' },
  { id: 'demo-admin-1', email: 'admin@test.com', password: 'password123', name: 'Salma Adel', role: 'ADMIN' },
];

demoAccounts.forEach(acc => {
  mockUsers.set(acc.id, acc);
});

const pendingMentors = [
  { id: 'm1', name: 'Karim Hassan', email: 'karim@batu.edu.eg', status: 'PENDING', cfHandle: 'karim_ecpc', cfVerified: true, cfRating: 1890 },
  { id: 'm2', name: 'Nourhan Mostafa', email: 'nour@batu.edu.eg', status: 'PENDING', cfHandle: 'nour_batu', cfVerified: true, cfRating: 1645 },
  { id: 'm3', name: 'Ziad El-Gamal', email: 'ziad@batu.edu.eg', status: 'PENDING', cfHandle: 'ziad_g', cfVerified: true, cfRating: 1420 },
];

// Seed realistic initial help requests for demo flows
const sampleCppCode = `#include <bits/stdc++.h>
using namespace std;
int main() {
    int t; cin >> t;
    while (t--) {
        int n, f, a, b;
        cin >> n >> f >> a >> b;
        vector<int> m(n);
        for (int &x : m) cin >> x;
        int prev = 0;
        for (int i = 0; i < n; i++) {
            f -= min((m[i] - prev) * a, b);
            prev = m[i];
        }
        cout << (f > 0 ? "YES\\n" : "NO\\n");
    }
}`;

mockHelpRequests.set('1', {
  id: '1',
  status: 'ANSWERED',
  learner: { id: 'demo-learner-1', name: 'Youssef Tarek', cfHandle: 'youssef_batu' },
  mentor: { id: 'demo-mentor-1', name: 'Omar El-Sayed' },
  problem: {
    contestId: '1921',
    index: 'C',
    name: 'Sending Messages',
    tags: ['greedy', 'math'],
    rating: 900,
    url: 'https://codeforces.com/contest/1921/problem/C',
  },
  language: 'GNU C++20',
  code: sampleCppCode,
  verdict: 'Wrong Answer on test 7',
  failingTest: null,
  note: 'My formula matches the sample tests, why does test 7 fail?',
  createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
  updatedAt: new Date().toISOString(),
});

mockHelpRequests.set('2', {
  id: '2',
  status: 'OPEN',
  learner: { id: 'demo-learner-1', name: 'Youssef Tarek', cfHandle: 'youssef_batu' },
  mentor: null,
  problem: {
    contestId: '1873',
    index: 'E',
    name: 'Building an Aquarium',
    tags: ['binary search', 'sortings'],
    rating: 1100,
    url: 'https://codeforces.com/contest/1873/problem/E',
  },
  language: 'GNU C++20',
  code: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int t; cin >> t;
    while (t--) {
        int n; long long x; cin >> n >> x;
        vector<long long> a(n);
        for (auto &v : a) cin >> v;
        long long h = 1;
        while (true) {
            long long need = 0;
            for (auto v : a) need += max(0LL, h - v);
            if (need > x) break;
            h++;
        }
        cout << h - 1 << "\\n";
    }
}`,
  verdict: 'TLE on test 4',
  failingTest: null,
  note: 'Linear search over height h gets TLE when x is 10^9.',
  createdAt: new Date(Date.now() - 600 * 1000).toISOString(),
  updatedAt: new Date().toISOString(),
});

mockHints.set('1-1', {
  id: '1-1',
  requestId: '1',
  level: 1,
  aiDraft: 'Your greedy choice between staying on and turning off is spot-on. Take a closer look at the maximum values of m[i], a, and f in the problem statement.',
  finalText: 'Your greedy choice between staying on and turning off is spot-on. Take a closer look at the maximum values of m[i], a, and f in the problem statement.',
  approvedByMentor: true,
  sentAt: new Date(Date.now() - 1800 * 1000).toISOString(),
  learnerFeedback: null,
});

function generateId() {
  return Math.random().toString(36).substring(2, 10);
}

function getStoredUser() {
  if (currentUser) return currentUser;
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('user');
      if (saved) {
        currentUser = JSON.parse(saved);
        return currentUser;
      }
    } catch (e) {}
  }
  return null;
}

async function mockRequest(endpoint, config) {
  const { method, body } = config;
  const parsedBody = body ? JSON.parse(body) : null;
  const activeUser = getStoredUser();

  await new Promise(resolve => setTimeout(resolve, 200));

  if (endpoint === '/auth/register' && method === 'POST') {
    const { email, name, role } = parsedBody;
    const user = {
      id: generateId(),
      email,
      name,
      role,
      createdAt: new Date().toISOString(),
    };
    const token = 'mock-jwt-token-' + user.id;
    mockUsers.set(user.id, user);
    currentUser = user;
    return { user, token };
  }

  if (endpoint === '/auth/login' && method === 'POST') {
    const { email } = parsedBody;
    const user = Array.from(mockUsers.values()).find(u => u.email === email);
    if (!user) {
      throw new ApiError('UNAUTHENTICATED', 'Invalid credentials');
    }
    const token = 'mock-jwt-token-' + user.id;
    currentUser = user;
    return { user, token };
  }

  if (endpoint === '/auth/me' && method === 'GET') {
    if (!activeUser) {
      throw new ApiError('UNAUTHENTICATED', 'Not authenticated');
    }
    const profile = activeUser.role === 'LEARNER'
      ? { preferredLanguage: 'CPP', goal: 'IMPROVE_RATING', level: 'INTERMEDIATE', cfHandle: activeUser.cfHandle || 'youssef_batu', cfVerified: true }
      : { status: 'APPROVED', cfHandle: activeUser.cfHandle || 'omar_batu', cfVerified: true, cfRating: activeUser.cfRating || 1742, averageRating: 4.8, ratingsCount: 42 };
    return { user: activeUser, profile };
  }

  if (endpoint === '/learners/me/profile' && method === 'PATCH') {
    if (!activeUser || activeUser.role !== 'LEARNER') {
      throw new ApiError('FORBIDDEN', 'Only learners can update profile');
    }
    return {
      preferredLanguage: parsedBody.preferredLanguage || 'CPP',
      goal: parsedBody.goal || 'IMPROVE_RATING',
      level: parsedBody.level || 'INTERMEDIATE',
      cfHandle: activeUser.cfHandle || null,
      cfVerified: Boolean(activeUser.cfVerified),
    };
  }

  if (endpoint === '/topics' && method === 'GET') {
    return {
      items: [
        { id: '1', name: 'dp' },
        { id: '2', name: 'graphs' },
        { id: '3', name: 'binary search' },
        { id: '4', name: 'math' },
        { id: '5', name: 'greedy' },
      ]
    };
  }

  if (endpoint === '/codeforces/verify/start' && method === 'POST') {
    const { handle } = parsedBody;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    return {
      handle,
      challenge: {
        contestId: '4',
        index: 'A',
        problemName: 'Watermelon',
        problemUrl: 'https://codeforces.com/problemset/problem/4/A',
        instruction: 'Submit a deliberate Compilation Error containing this exact token in a comment:'
      },
      expiresAt
    };
  }

  if (endpoint === '/codeforces/verify/check' && method === 'POST') {
    return {
      verified: true,
      cfRating: 980,
      cfRank: 'newbie'
    };
  }

  if (endpoint === '/help-requests' && method === 'POST') {
    if (!activeUser || activeUser.role !== 'LEARNER') {
      throw new ApiError('FORBIDDEN', 'Only learners can create help requests');
    }
    const { contestId, problemIndex, language, code, verdict, note } = parsedBody;
    const request = {
      id: String(mockRequestIdCounter++),
      status: 'OPEN',
      learner: { id: activeUser.id, name: activeUser.name, cfHandle: activeUser.cfHandle || 'youssef_batu' },
      mentor: null,
      problem: {
        contestId,
        index: problemIndex,
        name: `Problem ${contestId}${problemIndex}`,
        tags: ['greedy', 'implementation'],
        rating: 1100,
        url: `https://codeforces.com/contest/${contestId}/problem/${problemIndex}`
      },
      language,
      code,
      verdict,
      failingTest: null,
      note,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockHelpRequests.set(request.id, request);
    return { request };
  }

  if (endpoint.split('?')[0] === '/help-requests' && method === 'GET') {
    const queryStr = endpoint.split('?')[1] || '';
    const urlParams = new URLSearchParams(queryStr);
    const scope = urlParams.get('scope') || 'mine';
    const status = urlParams.get('status');

    let items = Array.from(mockHelpRequests.values());

    if (activeUser) {
      if (activeUser.role === 'LEARNER') {
        items = items.filter(r => r.learner.id === activeUser.id);
      } else if (activeUser.role === 'MENTOR') {
        if (scope === 'available') {
          items = items.filter(r => r.status === 'OPEN');
        } else {
          items = items.filter(r => r.mentor?.id === activeUser.id);
        }
      }
    }

    if (status) {
      items = items.filter(r => r.status === status);
    }

    return { items, page: 1, limit: 10, total: items.length };
  }

  if (endpoint.match(/^\/help-requests\/[^/]+$/) && method === 'GET') {
    const id = endpoint.split('/')[2];
    const request = mockHelpRequests.get(id);
    if (!request) {
      throw new ApiError('NOT_FOUND', 'Help request not found');
    }
    const hints = Array.from(mockHints.values()).filter(h => h.requestId === id);
    const topicHistory = [
      { topicId: '1', name: 'greedy', score: 58, solvedCount: 11, failedCount: 8, strength: 'MEDIUM' },
      { topicId: '2', name: 'graph traversal', score: 42, solvedCount: 5, failedCount: 7, strength: 'WEAK' },
      { topicId: '3', name: 'implementation', score: 84, solvedCount: 16, failedCount: 3, strength: 'STRONG' },
    ];
    return { request, hints, topicHistory };
  }

  if (endpoint.match(/^\/help-requests\/[^/]+\/claim$/) && method === 'POST') {
    const id = endpoint.split('/')[2];
    const request = mockHelpRequests.get(id);
    if (!request) {
      throw new ApiError('NOT_FOUND', 'Help request not found');
    }
    if (request.status !== 'OPEN') {
      throw new ApiError('CONFLICT', 'Request already claimed');
    }
    request.status = 'ASSIGNED';
    request.mentor = { id: activeUser?.id || 'demo-mentor-1', name: activeUser?.name || 'Omar El-Sayed' };
    request.updatedAt = new Date().toISOString();
    return { request };
  }

  if (endpoint.match(/^\/help-requests\/[^/]+\/draft-hints$/) && method === 'POST') {
    const id = endpoint.split('/')[2];
    const request = mockHelpRequests.get(id);
    if (!request) {
      throw new ApiError('NOT_FOUND', 'Help request not found');
    }
    return {
      hints: [
        { level: 1, aiDraft: 'Your greedy choice between staying on and turning off is spot-on. Take a closer look at the maximum values of m[i], a, and f in the problem statement.' },
        { level: 2, aiDraft: 'When m[i] - prev and a are both up to 10^9, their product reaches 10^18 before min() is even called—exceeding a 32-bit signed integer.' },
        { level: 3, aiDraft: 'Switch f, a, b, prev, and m[i] to 64-bit integers (long long), and ensure the multiplication happens in 64-bit before comparing with b.' }
      ]
    };
  }

  if (endpoint.match(/^\/help-requests\/[^/]+\/hints\/\d+$/) && method === 'PUT') {
    const parts = endpoint.split('/');
    const id = parts[2];
    const level = parseInt(parts[4]);
    const { finalText } = parsedBody;
    const hintId = `${id}-${level}`;
    const existing = mockHints.get(hintId);
    const hint = {
      id: hintId,
      requestId: id,
      level,
      aiDraft: existing?.aiDraft || null,
      finalText,
      approvedByMentor: existing?.approvedByMentor || false,
      sentAt: existing?.sentAt || null,
      learnerFeedback: existing?.learnerFeedback || null
    };
    mockHints.set(hintId, hint);
    return { hint };
  }

  if (endpoint.match(/^\/help-requests\/[^/]+\/hints\/\d+\/send$/) && method === 'POST') {
    const parts = endpoint.split('/');
    const id = parts[2];
    const level = parseInt(parts[4]);
    const hintId = `${id}-${level}`;
    const hint = mockHints.get(hintId);
    if (!hint) {
      throw new ApiError('NOT_FOUND', 'Hint not found');
    }
    hint.approvedByMentor = true;
    hint.sentAt = new Date().toISOString();
    const request = mockHelpRequests.get(id);
    if (request) {
      request.status = 'ANSWERED';
      request.updatedAt = new Date().toISOString();
    }
    return { hint, request };
  }

  if (endpoint.match(/^\/help-requests\/[^/]+\/hints\/\d+\/feedback$/) && method === 'POST') {
    const parts = endpoint.split('/');
    const id = parts[2];
    const level = parseInt(parts[4]);
    const { feedback } = parsedBody;
    const hintId = `${id}-${level}`;
    const hint = mockHints.get(hintId);
    if (!hint) {
      throw new ApiError('NOT_FOUND', 'Hint not found');
    }
    hint.learnerFeedback = feedback;
    const request = mockHelpRequests.get(id);
    if (request) {
      if (feedback === 'HELPED') {
        request.status = 'CLOSED';
      } else {
        request.status = 'ASSIGNED';
      }
      request.updatedAt = new Date().toISOString();
    }
    return { hint, request };
  }

  if (endpoint.match(/^\/help-requests\/[^/]+\/close$/) && method === 'POST') {
    const id = endpoint.split('/')[2];
    const request = mockHelpRequests.get(id);
    if (!request) {
      throw new ApiError('NOT_FOUND', 'Help request not found');
    }
    request.status = 'CLOSED';
    request.updatedAt = new Date().toISOString();
    return { request };
  }

  if (endpoint.startsWith('/admin/mentors') && method === 'GET') {
    return {
      items: pendingMentors.filter(m => m.status === 'PENDING'),
      page: 1,
      limit: 10,
      total: pendingMentors.filter(m => m.status === 'PENDING').length
    };
  }

  if (endpoint.match(/^\/admin\/mentors\/[^/]+\/approve$/) && method === 'POST') {
    const id = endpoint.split('/')[3];
    const found = pendingMentors.find(m => m.id === id);
    if (found) found.status = 'APPROVED';
    return found || { id, status: 'APPROVED' };
  }

  if (endpoint.match(/^\/admin\/mentors\/[^/]+\/reject$/) && method === 'POST') {
    const id = endpoint.split('/')[3];
    const found = pendingMentors.find(m => m.id === id);
    if (found) found.status = 'REJECTED';
    return found || { id, status: 'REJECTED' };
  }

  if (endpoint === '/settings/contest-mode' && method === 'GET') {
    return { enabled: contestModeEnabled };
  }

  if (endpoint === '/admin/settings/contest-mode' && method === 'PUT') {
    contestModeEnabled = Boolean(parsedBody.enabled);
    return { enabled: contestModeEnabled };
  }

  if (endpoint === '/learners/me/skill-profile' && method === 'GET') {
    return {
      cfHandle: activeUser?.cfHandle || 'youssef_batu',
      cfRating: activeUser?.cfRating || 980,
      topics: [
        { topicId: '1', name: 'implementation', score: 84, solvedCount: 16, failedCount: 3, strength: 'STRONG' },
        { topicId: '2', name: 'greedy', score: 58, solvedCount: 11, failedCount: 8, strength: 'MEDIUM' },
        { topicId: '3', name: 'graph traversal', score: 42, solvedCount: 5, failedCount: 7, strength: 'WEAK' },
      ],
      updatedAt: new Date().toISOString()
    };
  }

  if (endpoint === '/learners/me/learning-path' && method === 'GET') {
    return {
      items: [
        {
          order: 1,
          topicId: '1',
          topicName: 'Arrays & Prefix Sums',
          reason: 'Prerequisite cleared · 84% accuracy',
          problems: [
            { contestId: '1791', index: 'D', name: 'Distinct Split', rating: 1000, url: 'https://codeforces.com/contest/1791/problem/D' },
          ]
        },
        {
          order: 2,
          topicId: '2',
          topicName: 'Greedy & Two Pointers',
          reason: 'Active focus · 2 upsolves pending',
          problems: [
            { contestId: '1921', index: 'C', name: 'Sending Messages', rating: 900, url: 'https://codeforces.com/contest/1921/problem/C' },
          ]
        },
        {
          order: 3,
          topicId: '3',
          topicName: 'Graph Traversal (BFS/DFS)',
          reason: 'Weakest topic · 42% accuracy',
          problems: [
            { contestId: '1921', index: 'B', name: 'Arranging Cats', rating: 800, url: 'https://codeforces.com/contest/1921/problem/B' },
          ]
        },
        {
          order: 4,
          topicId: '4',
          topicName: 'Dynamic Programming',
          reason: 'Requires Graph Traversal >= 65%',
          problems: [
            { contestId: '1873', index: 'E', name: 'Building an Aquarium', rating: 1100, url: 'https://codeforces.com/contest/1873/problem/E' },
          ]
        }
      ]
    };
  }

  if (endpoint === '/upsolve' && method === 'GET') {
    return {
      items: [
        { id: 'u1', problem: { contestId: '1921', index: 'C', name: 'Sending Messages', rating: 900, url: 'https://codeforces.com/contest/1921/problem/C' }, status: 'TODO', createdAt: new Date().toISOString() },
        { id: 'u2', problem: { contestId: '1873', index: 'E', name: 'Building an Aquarium', rating: 1100, url: 'https://codeforces.com/contest/1873/problem/E' }, status: 'TODO', createdAt: new Date().toISOString() },
        { id: 'u3', problem: { contestId: '1791', index: 'D', name: 'Distinct Split', rating: 1000, url: 'https://codeforces.com/contest/1791/problem/D' }, status: 'SOLVED', createdAt: new Date().toISOString() },
      ]
    };
  }

  if (endpoint.match(/^\/upsolve\/[^/]+$/) && method === 'PATCH') {
    const id = endpoint.split('/')[2];
    return { id, status: parsedBody.status };
  }

  if (endpoint.startsWith('/resources') && method === 'GET') {
    const urlParams = new URLSearchParams(endpoint.split('?')[1]);
    const topicId = urlParams.get('topicId');
    return {
      items: [
        { id: 'r1', topicId: topicId || '3', topicName: 'Graph Traversal', title: 'BFS vs DFS: Choosing the Right Traversal', url: 'https://cp-algorithms.com/graph/breadth-first-search.html' },
        { id: 'r2', topicId: topicId || '2', topicName: 'Greedy & Types', title: 'Avoiding 32-bit Overflow in C++ Contests', url: 'https://usaco.guide/bronze/intro-greedy' },
      ]
    };
  }

  if (endpoint === '/saved-problems' && method === 'GET') {
    return {
      items: [
        { id: 's1', contestId: '1921', index: 'C', name: 'Sending Messages', topic: 'greedy', rating: 900, url: 'https://codeforces.com/contest/1921/problem/C', status: 'IN_PROGRESS', notes: 'Need to work on overflow handling' },
        { id: 's2', contestId: '1873', index: 'E', name: 'Building an Aquarium', topic: 'binary search', rating: 1100, url: 'https://codeforces.com/contest/1873/problem/E', status: 'SAVED', notes: '' },
        { id: 's3', contestId: '1791', index: 'D', name: 'Distinct Split', topic: 'implementation', rating: 1000, url: 'https://codeforces.com/contest/1791/problem/D', status: 'SOLVED', notes: 'Solved after help' },
      ]
    };
  }

  throw new ApiError('NOT_FOUND', 'Endpoint not found in mocks');
}

export { mockRequest };
