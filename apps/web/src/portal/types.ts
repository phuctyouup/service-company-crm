// apps/web/src/portal/types.ts
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
        firstName?: string;
        lastName?: string
      };
    }
  }
}
export interface Customer {
  id: string;
  firstName?: string;
  lastName?: string;
  email: string;
  workHistory?: {
    serviceAddress?: string;
    primaryPhone?: string;
    projectType?: string;
  };
  orders: Order[];
  documents: Document[];
}

export interface Order {
  id: string;
  status: string;
  tasks: Task[];
  contractNumber: number;
  division?: string;
}

export interface Task {
  id: number;
  firstName?: string;
  lastName?: string;
  title: string;        // ← kept once
  description: string;  // ← kept once
  status: "completed" | "in-progress" | "pending" | "upcoming";
  completedDate?: string;
  dueDate?: string;
  documentType?: string;
  redirectUrl?: string;
}

export interface Document {
  id: string;
  title: string;
  type: string;
  uploadedAt: string;
  s3Key?: string;
}

export interface Message {
  text: string;
  sender: "user" | "betty";
  timestamp?: Date;
}

export type ViewType =
  | "landing"
  | "project-details"
  | "documents-gateway"
  | "all-documents"
  | "photos"
  | "upload"
  | "messages"
  | "questions";
