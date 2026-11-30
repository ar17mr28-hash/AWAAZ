import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  Department,
  DuplicateMatch,
  IssueCluster,
  StructuredComplaintAnalysis,
  SupportedLanguage,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const TOKEN_STORAGE_KEY = 'awaaz_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('You appear to be offline. Please check your internet connection and try again.');
  }

  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include',
      signal: options.signal ?? controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('The request timed out. Please try again.');
    }
    throw new Error('Could not reach the AWAAZ server. Please check your connection and try again.');
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      throw new Error('Received an invalid response from the server. Please try again.');
    }
  } else if (!response.ok) {
    throw new Error(`Server error (${response.status}). Please try again shortly.`);
  }

  if (!response.ok) {
    const payload = (data && typeof data === 'object' ? data : {}) as { error?: string };
    const message = payload.error || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const authApi = {
  register(payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
    preferredLang?: SupportedLanguage;
  }) {
    return apiRequest<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return apiRequest<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  guestDemo(payload?: {
    name?: string;
    preferredLang?: SupportedLanguage;
    city?: string;
  }) {
    return apiRequest<{ user: User; token: string }>('/auth/guest', {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
  },
  logout() {
    return apiRequest<{ message: string }>('/auth/logout', { method: 'POST' });
  },
  me() {
    return apiRequest<{ user: User }>('/auth/me');
  },
};

export const complaintsApi = {
  analyze(payload: {
    transcript: string;
    language: SupportedLanguage;
    city?: string;
    locality?: string;
    landmark?: string;
    affectedPeopleCount?: number;
  }) {
    return apiRequest<{
      analysis: StructuredComplaintAnalysis;
      providerStatus: {
        activeProvider: string;
        model: string;
        isDemoFallback: boolean;
      };
    }>('/complaints/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  checkDuplicates(payload: {
    category: ComplaintCategory;
    city: string;
    locality: string;
    description: string;
    latitude?: number | null;
    longitude?: number | null;
  }) {
    return apiRequest<{
      hasPotentialDuplicates: boolean;
      warning: string | null;
      matches: DuplicateMatch[];
    }>('/complaints/duplicates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  create(
    payload: {
      title: string;
      description: string;
      originalTranscript: string;
      language: SupportedLanguage;
      category: ComplaintCategory;
      subcategory: string;
      suggestedDepartment: string;
      priority: ComplaintPriority;
      priorityReason: string;
      severity: number;
      sentiment: string;
      issueDuration?: string | null;
      suggestedAction?: string | null;
      missingInformation: string[];
      aiConfidence: number;
      aiSource: string;
      address: string;
      city: string;
      locality: string;
      landmark?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      linkedParentId?: string | null;
    },
    files: File[]
  ) {
    const formData = new FormData();
    formData.append('payload', JSON.stringify(payload));
    for (const file of files) {
      formData.append('attachments', file);
    }
    return apiRequest<{ complaint: Complaint; notice: string }>('/complaints', {
      method: 'POST',
      body: formData,
    });
  },

  listMine() {
    return apiRequest<{
      complaints: Complaint[];
      summary: {
        total: number;
        pending: number;
        inProgress: number;
        resolved: number;
      };
    }>('/complaints');
  },

  getById(idOrCode: string) {
    return apiRequest<{ complaint: Complaint }>(`/complaints/${encodeURIComponent(idOrCode)}`);
  },

  update(
    idOrCode: string,
    payload: {
      title?: string;
      description?: string;
      address?: string;
      landmark?: string | null;
      linkedParentId?: string | null;
    }
  ) {
    return apiRequest<{ complaint: Complaint }>(`/complaints/${encodeURIComponent(idOrCode)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};

export const adminApi = {
  dashboard() {
    return apiRequest<{
      kpis: {
        total: number;
        newComplaints: number;
        pending: number;
        critical: number;
        inProgress: number;
        resolved: number;
      };
      recentComplaints: Complaint[];
      clusters: IssueCluster[];
      departments: Department[];
      recentAudit: Array<{
        id: string;
        action: string;
        previousVal?: string | null;
        newVal?: string | null;
        createdAt: string;
        actor: { name: string; role: string };
        complaint?: { complaintCode: string; title: string } | null;
      }>;
      demoDataNotice: string;
    }>('/admin/dashboard');
  },

  listComplaints(params: {
    search?: string;
    category?: string;
    priority?: string;
    status?: string;
    departmentId?: string;
    locality?: string;
    page?: number;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    return apiRequest<{
      items: Complaint[];
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    }>(`/admin/complaints?${sp.toString()}`);
  },

  updateStatus(
    idOrCode: string,
    payload: {
      status: ComplaintStatus;
      comment: string;
      resolutionSummary?: string;
    }
  ) {
    return apiRequest<{ complaint: Complaint }>(
      `/admin/complaints/${encodeURIComponent(idOrCode)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  assignDepartment(
    idOrCode: string,
    payload: { departmentId: string; comment?: string }
  ) {
    return apiRequest<{ complaint: Complaint }>(
      `/admin/complaints/${encodeURIComponent(idOrCode)}/assign`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  addNote(idOrCode: string, payload: { note: string; isInternal: boolean }) {
    return apiRequest<{ note: unknown }>(
      `/admin/complaints/${encodeURIComponent(idOrCode)}/notes`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  analytics() {
    return apiRequest<{
      categoryDistribution: Array<{ name: string; value: number }>;
      priorityDistribution: Array<{ name: string; value: number }>;
      statusDistribution: Array<{ name: string; value: number }>;
      trends: Array<{ date: string; submitted: number; resolved: number }>;
      departmentPerformance: Array<{
        id: string;
        code: string;
        name: string;
        slaHours: number;
        totalAssigned: number;
        resolved: number;
        open: number;
        resolutionRate: number;
      }>;
      clusters: IssueCluster[];
    }>('/admin/analytics');
  },

  departments() {
    return apiRequest<{ departments: Department[] }>('/admin/departments');
  },
};

export const systemApi = {
  health() {
    return apiRequest<{
      status: string;
      service: string;
      demoRecordsCount: number;
      disclaimer: string;
    }>('/health');
  },
  speechProviders() {
    return apiRequest<{
      providers: Array<{
        id: string;
        name: string;
        available: boolean;
        configured: boolean;
        mode: string;
        notes: string;
      }>;
    }>('/speech/providers');
  },
};
