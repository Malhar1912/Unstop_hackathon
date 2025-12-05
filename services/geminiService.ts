import { GoogleGenAI, FunctionDeclaration, Type, Chat, LiveServerMessage } from "@google/genai";
import { INITIAL_SYSTEM_INSTRUCTION } from "../constants";

// Tool Declarations
const updateCalculatorTool: FunctionDeclaration = {
  name: "update_calculator",
  description: "Update the loan calculator dashboard to show the user estimated EMIs for a specific amount, tenure, and interest rate.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: { type: Type.NUMBER, description: "Loan amount in INR" },
      tenure: { type: Type.NUMBER, description: "Tenure in months" },
      interestRate: { type: Type.NUMBER, description: "Annual Interest Rate (e.g., 11.99)" }
    },
    required: ["amount", "tenure", "interestRate"],
  },
};

const checkEligibilityTool: FunctionDeclaration = {
  name: "check_eligibility",
  description: "Check user eligibility based on PAN and Income. Triggers the KYC view.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      pan: { type: Type.STRING, description: "Permanent Account Number" },
      income: { type: Type.NUMBER, description: "Monthly Income in INR" },
      name: { type: Type.STRING, description: "User's full name" }
    },
    required: ["pan", "income", "name"],
  },
};

const generateSanctionTool: FunctionDeclaration = {
  name: "generate_sanction",
  description: "Generate the final sanction letter after approval.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      finalAmount: { type: Type.NUMBER, description: "Approved Loan Amount" },
      tenure: { type: Type.NUMBER, description: "Approved Tenure" }
    },
    required: ["finalAmount", "tenure"],
  },
};

// Interface for the hook
interface GeminiHookProps {
  apiKey: string;
}

export class GeminiService {
  private ai: GoogleGenAI;
  private chat: Chat;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
    this.chat = this.ai.chats.create({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: INITIAL_SYSTEM_INSTRUCTION,
        temperature: 0.7,
        tools: [{ functionDeclarations: [updateCalculatorTool, checkEligibilityTool, generateSanctionTool] }]
      }
    });
  }

  async sendMessage(message: string, onToolCall: (name: string, args: any) => Promise<any>): Promise<string> {
    try {
      let response = await this.chat.sendMessage({ message });
      
      // Handle Tool Calls Loop
      while (response.candidates?.[0]?.content?.parts?.some(p => p.functionCall)) {
        const part = response.candidates[0].content.parts.find(p => p.functionCall);
        if (part && part.functionCall) {
          const { name, args } = part.functionCall;
          
          // Execute client-side logic
          const toolResult = await onToolCall(name, args);
          
          // Send result back to Gemini
          response = await this.chat.sendMessage({
            content: [{
              functionResponse: {
                name: name,
                response: { result: toolResult }
              }
            }]
          });
        }
      }

      return response.text || "I'm processing that information.";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "I apologize, but I'm having trouble connecting to our servers right now. Please try again.";
    }
  }
}