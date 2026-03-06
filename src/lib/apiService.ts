/**
 * Central API service — all fetch calls to Django backend
 * Django runs at http://localhost:8000
 */

const BASE_URL = 'http://localhost:8000/api';

// ─── TYPES ────────────────────────────────────────────────────────────────────

export interface Project {
    id: number;
    name: string;
    client: string;
    startDate: string;
    endDate: string;
    status: string;
    stage?: string;
    progressPercentage?: number;
    location?: string;
    area?: number | null;
    totalBudget: number;
    materialCost: number;
    labourCost: number;
    equipmentCost: number;
    miscCost: number;
    totalSpent?: number;
}

export interface Expense {
    id: number;
    projectId: number;
    projectName: string;
    category: string;
    amount: number;
    date: string;
    description: string;
    hasReceipt: boolean;
}

export interface Contractor {
    id: number;
    name: string;
    contact: string;
    specialty: string;
}

export interface Payment {
    id: number;
    contractorId: number;
    contractorName: string;
    projectId: number;
    projectName: string;
    amount: number;
    date: string;
    status: 'Paid' | 'Pending';
}

export interface DashboardData {
    totalBudget: number;
    totalSpent: number;
    remainingBudget: number;
    pendingPayments: number;
    budgetVsActual: { name: string; Budget: number; Actual: number }[];
    expenseDistribution: { name: string; value: number }[];
    alerts: { type: string; message: string }[];
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${BASE_URL}${path}`, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    if (!response.ok) {
        const text = await response.text();
        throw new Error(`API error ${response.status}: ${text}`);
    }
    return response.json() as Promise<T>;
}

// ─── PROJECTS ────────────────────────────────────────────────────────────────

export const apiService = {
    // --- Dashboard ---
    getDashboard: () => request<DashboardData>('/projects/dashboard/'),

    // --- Projects ---
    getProjects: () => request<Project[]>('/projects/'),
    getProject: (id: number) => request<Project>(`/projects/${id}/`),
    createProject: (data: Partial<Project>) =>
        request<Project>('/projects/', { method: 'POST', body: JSON.stringify(data) }),
    updateProject: (id: number, data: Partial<Project>) =>
        request<Project>(`/projects/${id}/`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteProject: (id: number) =>
        request<{ success: boolean }>(`/projects/${id}/`, { method: 'DELETE' }),

    // --- Expenses ---
    getExpenses: () => request<Expense[]>('/expenses/'),
    createExpense: (data: Partial<Expense>) =>
        request<Expense>('/expenses/', { method: 'POST', body: JSON.stringify(data) }),
    updateExpense: (id: number, data: Partial<Expense>) =>
        request<Expense>(`/expenses/${id}/`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteExpense: (id: number) =>
        request<{ success: boolean }>(`/expenses/${id}/`, { method: 'DELETE' }),

    // --- Contractors ---
    getContractors: () => request<Contractor[]>('/contractors/'),
    createContractor: (data: Partial<Contractor>) =>
        request<Contractor>('/contractors/', { method: 'POST', body: JSON.stringify(data) }),
    updateContractor: (id: number, data: Partial<Contractor>) =>
        request<Contractor>(`/contractors/${id}/`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteContractor: (id: number) =>
        request<{ success: boolean }>(`/contractors/${id}/`, { method: 'DELETE' }),

    // --- Payments ---
    getPayments: () => request<Payment[]>('/payments/'),
    createPayment: (data: Partial<Payment>) =>
        request<Payment>('/payments/', { method: 'POST', body: JSON.stringify(data) }),
    updatePayment: (id: number, data: Partial<Payment>) =>
        request<Payment>(`/payments/${id}/`, { method: 'PUT', body: JSON.stringify(data) }),
    deletePayment: (id: number) =>
        request<{ success: boolean }>(`/payments/${id}/`, { method: 'DELETE' }),

    // --- ML Estimator ---
    predictBudget: (payload: object) =>
        request<{ ruleBasedCost: number; predictedCost: number | null; confidenceScore: number; logId: number }>(
            '/projects/predict/',
            { method: 'POST', body: JSON.stringify(payload) }
        ),
    downloadReport: (logId: number) => {
        window.location.href = `${BASE_URL}/projects/download-report/?logId=${logId}`;
    },
};

export default apiService;
