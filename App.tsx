import React, { useState, useEffect, useRef } from 'react';
import { GeminiService } from './services/geminiService';
import { Dashboard } from './components/Dashboard';
import { Message, Sender, DashboardState, LoanParams, UserProfile, LoanOffer } from './types';
import { DEFAULT_LOAN_PARAMS, TATA_BLUE, LOAN_PURPOSES } from './constants';

const App: React.FC = () => {
  // --- State ---
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [dashboardState, setDashboardState] = useState<DashboardState>(DashboardState.WELCOME);
  const [selectedPurpose, setSelectedPurpose] = useState<string>(LOAN_PURPOSES[0]);
  
  // Business Data State
  const [loanParams, setLoanParams] = useState<LoanParams>(DEFAULT_LOAN_PARAMS);
  const [userProfile, setUserProfile] = useState<UserProfile>({ name: 'Guest', pan: '', monthlyIncome: 0 });
  const [loanOffer, setLoanOffer] = useState<LoanOffer | undefined>(undefined);

  // Refs
  const geminiService = useRef<GeminiService | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- Initialization ---
  useEffect(() => {
    if (process.env.API_KEY) {
      geminiService.current = new GeminiService(process.env.API_KEY);
      // Initial Greeting
      addMessage(Sender.BOT, "Hello! Welcome to Tata Capital. I'm your dedicated relationship manager. How can I help you realize your dreams today?");
    } else {
        addMessage(Sender.SYSTEM, "Error: API Key not found in environment variables.");
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // --- Helpers ---
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const addMessage = (sender: Sender, text: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      sender,
      text,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
  };

  // --- Tool Callbacks ---
  const handleToolCall = async (name: string, args: any): Promise<any> => {
    console.log(`Tool Called: ${name}`, args);

    switch (name) {
      case 'update_calculator':
        setLoanParams(prev => ({
          ...prev,
          amount: args.amount,
          tenure: args.tenure,
          interestRate: args.interestRate ?? prev.interestRate
        }));
        setDashboardState(DashboardState.CALCULATOR);
        return { status: "success", message: "Calculator updated on user screen." };

      case 'check_eligibility':
        // Simulate an API call latency
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        const isEligible = args.income > 25000;
        const creditScore = isEligible ? 750 + Math.floor(Math.random() * 100) : 600;
        
        setUserProfile({
          name: args.name,
          pan: args.pan,
          monthlyIncome: args.income,
          creditScore
        });

        setDashboardState(DashboardState.CALCULATOR); // Keep calculator visible but maybe update status?
        
        if (isEligible) {
          return { 
            status: "eligible", 
            creditScore, 
            maxAmount: args.income * 20,
            message: "Congratulations, you're eligible! Your credit score is excellent. Ask the user if they would like to generate the sanction letter now." 
          };
        } else {
          return { 
            status: "ineligible", 
            reason: "Income below threshold",
            message: "We couldn't approve your loan based on the provided income. Unfortunately, we require a minimum monthly income of ₹25,000 to proceed."
          };
        }

      case 'generate_sanction':
        setLoanOffer({
          approvedAmount: args.finalAmount,
          finalRate: loanParams.interestRate, // Keeping same for simplicity
          processingFee: 1999,
          emi: Math.round((args.finalAmount * (loanParams.interestRate/1200))/(1 - Math.pow(1 + loanParams.interestRate/1200, -args.tenure)))
        });
        setDashboardState(DashboardState.SANCTION_LETTER);
        return { status: "generated", message: "Sanction letter displayed." };

      default:
        return { status: "error", message: "Unknown tool" };
    }
  };

  // --- Event Handlers ---
  const handleSendMessage = async () => {
    if (!inputText.trim() || !geminiService.current) return;

    const text = inputText;
    setInputText('');
    addMessage(Sender.USER, text);
    setIsTyping(true);

    try {
      const response = await geminiService.current.sendMessage(text, handleToolCall);
      addMessage(Sender.BOT, response);
    } catch (error) {
      addMessage(Sender.SYSTEM, "Sorry, something went wrong.");
    } finally {
      setIsTyping(false);
    }
  };

  const handlePurposeChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newPurpose = e.target.value;
    setSelectedPurpose(newPurpose);

    if (geminiService.current && newPurpose !== 'General') {
      setIsTyping(true);
      try {
        // We send a hidden system message to Gemini to update context
        const contextMessage = `[SYSTEM UPDATE] User has selected Loan Purpose: ${newPurpose}. Please acknowledge this change and adapt your response to be relevant to ${newPurpose}. If it's a Wedding, Congratulate them. If Medical, show empathy.`;
        
        const response = await geminiService.current.sendMessage(contextMessage, handleToolCall);
        addMessage(Sender.BOT, response);
      } catch (error) {
        console.error("Failed to update context", error);
      } finally {
        setIsTyping(false);
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // --- Render ---
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-6xl h-[90vh] bg-white shadow-2xl rounded-2xl flex flex-col md:flex-row overflow-hidden border border-gray-200">
        
        {/* Left: Chat Interface */}
        <div className="w-full md:w-5/12 flex flex-col bg-slate-50 border-r border-gray-100">
          
          {/* Header */}
          <div className="bg-white p-4 border-b border-gray-100 flex items-center shadow-sm z-10 justify-between">
            <div className="flex items-center">
              <div className="w-10 h-10 rounded-full bg-[#00599d] flex items-center justify-center text-white font-bold mr-3 shadow-sm flex-shrink-0">
                TC
              </div>
              <div>
                <h1 className="font-bold text-gray-800 text-lg leading-tight">Tata Capital</h1>
                <p className="text-xs text-green-600 flex items-center font-medium">
                  <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5 animate-pulse"></span>
                  Assistant
                </p>
              </div>
            </div>
            
            {/* Purpose Selector */}
            <div className="ml-2">
              <select 
                value={selectedPurpose}
                onChange={handlePurposeChange}
                className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-gray-50 text-gray-700 outline-none focus:border-[#00599d] cursor-pointer hover:bg-white transition-colors"
              >
                {LOAN_PURPOSES.map(p => (
                  <option key={p} value={p}>{p === 'General' ? 'Select Purpose' : p}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex w-full ${msg.sender === Sender.USER ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                    msg.sender === Sender.USER
                      ? 'bg-[#00599d] text-white rounded-br-none'
                      : msg.sender === Sender.SYSTEM
                      ? 'bg-red-50 text-red-600 border border-red-100'
                      : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start w-full">
                <div className="bg-white border border-gray-100 p-3 rounded-2xl rounded-bl-none shadow-sm flex items-center space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 bg-white border-t border-gray-100">
            <div className="flex items-center space-x-2 relative">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                className="flex-1 p-3 pr-12 rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#00599d]/20 focus:border-[#00599d] transition-all bg-gray-50 hover:bg-white"
                disabled={isTyping}
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputText.trim() || isTyping}
                className={`absolute right-1.5 p-2 rounded-full transition-colors ${
                  inputText.trim() 
                    ? 'bg-[#00599d] text-white hover:bg-blue-800 shadow-md' 
                    : 'bg-gray-200 text-gray-400'
                }`}
              >
                <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
            <div className="text-center mt-2">
               <p className="text-[10px] text-gray-400">Powered by Gemini AI • Tata Capital Security Standards</p>
            </div>
          </div>
        </div>

        {/* Right: Dynamic Dashboard */}
        <div className="hidden md:block w-7/12 bg-gray-50 border-l border-gray-100 overflow-hidden">
          <Dashboard 
            state={dashboardState} 
            loanParams={loanParams} 
            userProfile={userProfile}
            loanOffer={loanOffer}
          />
        </div>

        {/* Mobile Overlay for Dashboard (Optional - for this demo, focusing on split view) */}
      </div>
    </div>
  );
};

export default App;