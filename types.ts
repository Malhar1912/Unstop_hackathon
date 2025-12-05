export enum Sender {
  USER = 'user',
  BOT = 'bot',
  SYSTEM = 'system'
}

export interface Message {
  id: string;
  sender: Sender;
  text: string;
  timestamp: Date;
  isThinking?: boolean;
}

export enum DashboardState {
  WELCOME = 'WELCOME',
  CALCULATOR = 'CALCULATOR',
  KYC_FORM = 'KYC_FORM',
  OFFER_DETAILS = 'OFFER_DETAILS',
  SANCTION_LETTER = 'SANCTION_LETTER'
}

export interface LoanParams {
  amount: number;
  tenure: number; // in months
  interestRate: number; // percentage
}

export interface UserProfile {
  name: string;
  pan: string;
  monthlyIncome: number;
  creditScore?: number;
}

export interface LoanOffer {
  approvedAmount: number;
  finalRate: number;
  processingFee: number;
  emi: number;
}