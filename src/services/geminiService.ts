import { GoogleGenAI } from "@google/genai";
import { Transaction, Account, Category, TransactionType, TransactionNature } from '../types';

// SAFE ENVIRONMENT VARIABLE ACCESS FOR VITE
// Vite uses import.meta.env, Node uses process.env
const getApiKey = () => {
  try {
    // @ts-ignore
    return import.meta.env.VITE_API_KEY;
  } catch {
    try {
      return process.env.API_KEY;
    } catch {
      return '';
    }
  }
};

const apiKey = getApiKey() || ''; 

const ai = new GoogleGenAI({ apiKey });

export const getFinancialAdvice = async (
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[]
): Promise<string> => {
  if (!apiKey) {
    return "Vui lòng cấu hình API Key để sử dụng tính năng AI Advisor.";
  }

  try {
    // 1. Filter Data for the Last 7 Days
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const weeklyTransactions = transactions.filter(t => new Date(t.date) >= sevenDaysAgo);

    // 2. Calculate Weekly Metrics
    let weeklyIncome = 0;
    let weeklyExpense = 0;
    const expenseByCategory: Record<string, number> = {};
    const riskyTransactions: string[] = [];

    weeklyTransactions.forEach(t => {
        if (t.type === TransactionType.INCOME) {
            weeklyIncome += t.amount;
        } else if (t.type === TransactionType.EXPENSE) {
            weeklyExpense += t.amount;
            
            // Group by Category
            const catName = categories.find(c => c.id === t.categoryId)?.name || 'Khác';
            expenseByCategory[catName] = (expenseByCategory[catName] || 0) + t.amount;

            // Flag high value items (e.g., > 500k for single expense - simple heuristic)
            if (t.amount > 500000) {
                riskyTransactions.push(`${t.content} (${t.amount.toLocaleString()}đ)`);
            }
        }
    });

    // 3. Find Top Spending Categories
    const topCategories = Object.entries(expenseByCategory)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([name, amount]) => `${name}: ${amount.toLocaleString()}đ`)
        .join(', ');

    // 4. Construct the Prompt
    const prompt = `
      Đóng vai một chuyên gia quản lý tài chính cá nhân sắc sảo và thực tế. Hãy phân tích tình hình tài chính của tôi trong **7 ngày qua** dựa trên dữ liệu sau:

      - **Tổng thu tuần này:** ${weeklyIncome.toLocaleString()} VND
      - **Tổng chi tuần này:** ${weeklyExpense.toLocaleString()} VND
      - **Cán cân:** ${weeklyIncome - weeklyExpense > 0 ? "Dư dả" : "Bội chi (Cảnh báo!)"}
      - **Top 3 danh mục tốn tiền nhất:** ${topCategories || "Không có"}
      - **Các khoản chi lớn đáng ngờ:** ${riskyTransactions.join(', ') || "Không có"}

      Hãy đưa ra lời khuyên ngắn gọn (khoảng 3-4 câu) tập trung vào:
      1. **Đánh giá:** Tôi đang tiêu xài hoang phí hay tiết kiệm tốt trong tuần qua?
      2. **Vạch lá tìm sâu:** Chỉ ra cụ thể khoản nào có vẻ không đáng chi hoặc quá nhiều.
      3. **Hành động:** Một hành động cụ thể tôi nên làm ngay để cải thiện.
      
      Giọng điệu: Thẳng thắn, thân thiện, dùng tiếng Việt tự nhiên. Không chào hỏi rườm rà.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Không thể phân tích dữ liệu lúc này.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Đã xảy ra lỗi khi kết nối với AI Advisor.";
  }
};

export interface ScannedReceiptData {
    amount: number;
    content: string;
    date: string; // ISO format
    categoryGuess?: string;
}

export const scanReceipt = async (base64Image: string): Promise<ScannedReceiptData | null> => {
    if (!apiKey) {
        alert("Chưa cấu hình API Key.");
        return null;
    }

    try {
        // Remove header "data:image/jpeg;base64," if present
        const cleanBase64 = base64Image.split(',')[1];

        const prompt = `
            Analyze this receipt image. Extract the following information and return it in a strictly valid JSON format (no markdown code blocks):
            
            {
                "amount": number (The total amount paid, clean number, no currency symbols),
                "content": string (The merchant name or main items purchased, short summary in Vietnamese),
                "date": string (The date and time found on receipt in ISO 8601 format YYYY-MM-DDTHH:mm. If time is missing, use 12:00),
                "categoryGuess": string (Guess the category in Vietnamese, e.g., "Ăn uống", "Mua sắm", "Di chuyển", "Y tế")
            }

            If you cannot read the receipt, return null.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } },
                    { text: prompt }
                ]
            }
        });

        const text = response.text;
        if (!text) return null;

        // Clean markdown blocks if Gemini adds them
        const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanJson) as ScannedReceiptData;

    } catch (error) {
        console.error("Receipt Scan Error:", error);
        return null;
    }
};