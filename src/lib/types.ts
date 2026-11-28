export type Role = "parent" | "child";

export interface Member {
  id: string;
  name: string;
  role: Role;
  avatar: string; // emoji в прототипе, avatar_url в реальной БД
  balance: number; // целые тенге
}

export type TxType = "income" | "expense";

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: TxType;
  category: string;
  description: string;
  createdAt: string; // ISO
}

export interface Goal {
  id: string;
  childId: string;
  title: string;
  emoji: string;
  targetAmount: number;
  currentAmount: number;
  status: "active" | "completed";
  interestRate: number | null; // % за неделю, null — проценты выключены
  interestEarnedTotal: number;
}

export type TaskStatus = "open" | "pending_approval" | "completed";

export interface Task {
  id: string;
  assignedTo: string;
  title: string;
  reward: number;
  status: TaskStatus;
}

export type Frequency = "weekly" | "biweekly" | "monthly";

export interface Allowance {
  childId: string;
  amount: number;
  frequency: Frequency;
  dayOfWeek: number; // 1 = понедельник … 7 = воскресенье
  autoSavePercent: number;
  goalId: string | null;
  isActive: boolean;
}
