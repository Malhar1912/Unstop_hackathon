import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { DashboardState, LoanParams, LoanOffer, UserProfile } from '../types';
import { TATA_BLUE, TATA_RED } from '../constants';

interface DashboardProps {
  state: DashboardState;
  loanParams: LoanParams;
  userProfile: UserProfile;
  loanOffer?: LoanOffer;
}

export const Dashboard: React.FC<DashboardProps> = ({ state, loanParams, userProfile, loanOffer }) => {

  // Calculator Logic
  const monthlyRate = loanParams.interestRate / 12 / 100;
  const emi = Math.round(
    (loanParams.amount * monthlyRate * Math.pow(1 + monthlyRate, loanParams.tenure)) /
    (Math.pow(1 + monthlyRate, loanParams.tenure) - 1)
  );
  const totalAmount = emi * loanParams.tenure;
  const totalInterest = totalAmount - loanParams.amount;

  const chartData = [
    { name: 'Principal', value: loanParams.amount },
    { name: 'Interest', value: totalInterest },
  ];

  const renderContent = () => {
    switch (state) {
      case DashboardState.WELCOME:
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-6">
              <svg className="w-10 h-10 text-[#00599d]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Welcome to Tata Capital</h2>
            <p className="text-gray-600">
              I'm your personal loan assistant. Tell me about your plans, and I'll customize a loan offer just for you.
            </p>
          </div>
        );

      case DashboardState.CALCULATOR:
      case DashboardState.KYC_FORM: // Keep showing calculator during generic KYC talk until data is submitted
        return (
          <div className="h-full flex flex-col p-6 animate-fade-in">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Loan Estimator</h3>
            
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-500">Amount</p>
                  <p className="text-xl font-bold text-gray-800">₹{loanParams.amount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Tenure</p>
                  <p className="text-xl font-bold text-gray-800">{loanParams.tenure} Months</p>
                </div>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      <Cell fill={TATA_BLUE} />
                      <Cell fill={TATA_RED} />
                    </Pie>
                    <Tooltip formatter={(value: number) => `₹${value.toLocaleString()}`} />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
              <div className="flex justify-between items-center mb-1">
                <span className="text-gray-600">Estimated EMI</span>
                <span className="text-2xl font-bold text-[#00599d]">₹{emi.toLocaleString()}</span>
              </div>
              <p className="text-xs text-gray-500 text-right">@ {loanParams.interestRate}% p.a.</p>
            </div>
          </div>
        );

      case DashboardState.SANCTION_LETTER:
        return (
          <div className="h-full overflow-y-auto p-8 bg-white border-l-4 border-[#00599d]">
            <div className="flex justify-between items-start mb-8">
              <div className="text-2xl font-bold text-[#00599d]">TATA CAPITAL</div>
              <div className="text-right text-xs text-gray-500">
                Ref: TC/PL/{Math.floor(Math.random() * 100000)}<br />
                Date: {new Date().toLocaleDateString()}<br />
                Offer valid for 7 days
              </div>
            </div>

            <h2 className="text-xl font-bold text-gray-800 mb-6 text-center uppercase tracking-wide border-b pb-4">
              Loan Sanction Letter
            </h2>

            <div className="space-y-4 text-sm text-gray-700 mb-8">
              <p>Dear <strong>{userProfile.name}</strong>,</p>
              <p>We are pleased to inform you that your Personal Loan application has been approved in principle based on the details provided.</p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 mb-8">
              <div className="grid grid-cols-2 gap-y-4">
                <div className="text-gray-500">Sanctioned Amount</div>
                <div className="font-bold text-gray-900">₹{loanOffer?.approvedAmount.toLocaleString()}</div>

                <div className="text-gray-500">Tenure</div>
                <div className="font-bold text-gray-900">{loanOffer?.emi ? Math.round((loanOffer.approvedAmount * (1 + (loanOffer.finalRate/100)*(loanParams.tenure/12))) / loanOffer.emi) : loanParams.tenure} Months</div>

                <div className="text-gray-500">Interest Rate</div>
                <div className="font-bold text-gray-900">{loanOffer?.finalRate}% p.a.</div>

                <div className="text-gray-500">Processing Fee</div>
                <div className="font-bold text-gray-900">₹{loanOffer?.processingFee.toLocaleString()}</div>

                <div className="text-gray-500">Monthly EMI</div>
                <div className="font-bold text-[#e31837] text-lg">₹{loanOffer?.emi.toLocaleString()}</div>
              </div>
            </div>

            <div className="mb-8">
                <h3 className="text-sm font-bold text-gray-600 mb-3 uppercase tracking-wide">Applicant Details</h3>
                <div className="bg-white border border-gray-200 rounded-lg p-4 grid grid-cols-2 gap-4 shadow-sm">
                    <div>
                        <div className="text-xs text-gray-500 mb-1">PAN Number</div>
                        <div className="font-semibold text-gray-800 tracking-wider">{userProfile.pan || 'N/A'}</div>
                    </div>
                    <div>
                        <div className="text-xs text-gray-500 mb-1">Declared Monthly Income</div>
                        <div className="font-semibold text-gray-800">₹{userProfile.monthlyIncome.toLocaleString()}</div>
                    </div>
                </div>
            </div>

            <div className="text-center">
              <button className="bg-[#00599d] text-white px-8 py-3 rounded-full font-semibold shadow-lg hover:bg-blue-800 transition-colors">
                Accept Offer & Disburse
              </button>
              <p className="mt-4 text-xs text-gray-400">
                *Final disbursement subject to physical document verification.
                <br />
                *Processing fee is non-refundable.
              </p>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="h-full bg-white md:rounded-r-2xl overflow-hidden relative">
      {renderContent()}
    </div>
  );
};