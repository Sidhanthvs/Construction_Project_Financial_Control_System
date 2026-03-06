export interface Project {
  id: number;
  name: string;
  client: string;
  startDate: string;
  endDate: string;
  totalBudget: number;
  status: 'Active' | 'Completed';
  materialCost: number;
  labourCost: number;
  equipmentCost: number;
  miscCost: number;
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

export const projects: Project[] = [
  {
    id: 1,
    name: 'Downtown Office Complex',
    client: 'ABC Corporation',
    startDate: '2026-01-15',
    endDate: '2026-12-31',
    totalBudget: 5000000,
    status: 'Active',
    materialCost: 2000000,
    labourCost: 1800000,
    equipmentCost: 800000,
    miscCost: 400000,
  },
  {
    id: 2,
    name: 'Riverside Residential Tower',
    client: 'XYZ Developers',
    startDate: '2025-11-01',
    endDate: '2026-10-30',
    totalBudget: 8500000,
    status: 'Active',
    materialCost: 3500000,
    labourCost: 3000000,
    equipmentCost: 1500000,
    miscCost: 500000,
  },
  {
    id: 3,
    name: 'Shopping Mall Renovation',
    client: 'Metro Properties',
    startDate: '2025-09-01',
    endDate: '2025-12-31',
    totalBudget: 2500000,
    status: 'Completed',
    materialCost: 1000000,
    labourCost: 900000,
    equipmentCost: 400000,
    miscCost: 200000,
  },
  {
    id: 4,
    name: 'Highway Bridge Construction',
    client: 'State Transport Authority',
    startDate: '2026-02-01',
    endDate: '2027-01-31',
    totalBudget: 12000000,
    status: 'Active',
    materialCost: 6000000,
    labourCost: 4000000,
    equipmentCost: 1500000,
    miscCost: 500000,
  },
];

export const expenses: Expense[] = [
  {
    id: 1,
    projectId: 1,
    projectName: 'Downtown Office Complex',
    category: 'Materials',
    amount: 125000,
    date: '2026-02-01',
    description: 'Steel beams and concrete',
    hasReceipt: true,
  },
  {
    id: 2,
    projectId: 1,
    projectName: 'Downtown Office Complex',
    category: 'Labour',
    amount: 85000,
    date: '2026-02-03',
    description: 'Weekly labour costs',
    hasReceipt: true,
  },
  {
    id: 3,
    projectId: 2,
    projectName: 'Riverside Residential Tower',
    category: 'Equipment',
    amount: 45000,
    date: '2026-01-28',
    description: 'Crane rental',
    hasReceipt: false,
  },
  {
    id: 4,
    projectId: 4,
    projectName: 'Highway Bridge Construction',
    category: 'Materials',
    amount: 320000,
    date: '2026-02-02',
    description: 'Bridge construction materials',
    hasReceipt: true,
  },
  {
    id: 5,
    projectId: 2,
    projectName: 'Riverside Residential Tower',
    category: 'Miscellaneous',
    amount: 12000,
    date: '2026-02-04',
    description: 'Safety equipment and permits',
    hasReceipt: true,
  },
];

export const contractors: Contractor[] = [
  {
    id: 1,
    name: 'John Smith Construction',
    contact: '+1 234-567-8901',
    specialty: 'Structural Engineering',
  },
  {
    id: 2,
    name: 'Green Valley Electrical',
    contact: '+1 234-567-8902',
    specialty: 'Electrical Systems',
  },
  {
    id: 3,
    name: 'Metro Plumbing Services',
    contact: '+1 234-567-8903',
    specialty: 'Plumbing & HVAC',
  },
  {
    id: 4,
    name: 'Premium Interiors Ltd',
    contact: '+1 234-567-8904',
    specialty: 'Interior Design',
  },
  {
    id: 5,
    name: 'SafeBuild Security',
    contact: '+1 234-567-8905',
    specialty: 'Site Security',
  },
];

export const payments: Payment[] = [
  {
    id: 1,
    contractorId: 1,
    contractorName: 'John Smith Construction',
    projectId: 1,
    projectName: 'Downtown Office Complex',
    amount: 250000,
    date: '2026-01-31',
    status: 'Paid',
  },
  {
    id: 2,
    contractorId: 2,
    contractorName: 'Green Valley Electrical',
    projectId: 1,
    projectName: 'Downtown Office Complex',
    amount: 85000,
    date: '2026-02-05',
    status: 'Pending',
  },
  {
    id: 3,
    contractorId: 3,
    contractorName: 'Metro Plumbing Services',
    projectId: 2,
    projectName: 'Riverside Residential Tower',
    amount: 125000,
    date: '2026-01-28',
    status: 'Paid',
  },
  {
    id: 4,
    contractorId: 1,
    contractorName: 'John Smith Construction',
    projectId: 4,
    projectName: 'Highway Bridge Construction',
    amount: 500000,
    date: '2026-02-03',
    status: 'Pending',
  },
  {
    id: 5,
    contractorId: 4,
    contractorName: 'Premium Interiors Ltd',
    projectId: 2,
    projectName: 'Riverside Residential Tower',
    amount: 75000,
    date: '2026-01-25',
    status: 'Paid',
  },
];
