import React, { useState, useEffect } from "react";
import axios from "axios";

// ==================== TYPES ====================
interface Customer {
  id: string;
  name: string;
  email: string;
  workHistory?: {
    serviceAddress?: string;
    primaryPhone?: string;
    projectType?: string;
  };
  orders: Order[];
  documents: Document[];
}

interface Order {
  id: string;
  status: string;
  tasks: Task[];
  contractNumber: number;
  division?: string;
}

interface Task {
  id: number;
  title: string;
  status: "completed" | "in-progress" | "pending";
  description: string;
  documentType?: string;
  redirectUrl?: string;
}

interface Document {
  id: string;
  title: string;
  type: string;
  uploadedAt: string;
  s3Key?: string;
}

interface Message {
  text: string;
  sender: "user" | "betty";
  timestamp?: Date;
}
