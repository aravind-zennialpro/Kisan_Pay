export type UserRole = 'farmer' | 'dealer';

export interface UserProfile {
  uid: string;
  name: string;
  email?: string;
  mobile?: string;
  role: UserRole;
  createdAt: string;
}

export interface DeductionRules {
  low: number; // < 50 bags
  mid: number; // 50-100 bags
  high: number; // > 100 bags
}

export interface DealerRules {
  dealerUid: string;
  labourRatePerBag: number;
  deductions: DeductionRules;
  updatedAt: string;
}

export interface CalculationRecord {
  id?: string;
  uid: string;
  dealerUid?: string;
  cropName: string;
  totalWeight: number;
  rate: number;
  bags: number;
  deductionApplied: number;
  finalWeight: number;
  totalAmount: number;
  cashCut: number;
  labourCharges: number;
  tractorCharges: number;
  finalPayable: number;
  receiptUrl?: string;
  createdAt: string;
}

export interface OCRResult {
  totalWeight?: number;
  cropName?: string;
  date?: string;
}
