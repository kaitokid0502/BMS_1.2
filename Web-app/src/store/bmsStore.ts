import { create } from 'zustand';

export interface BMSData {
  timestamp: number;
  temp: number;
  voltages: number[];
  balancing: number;
  balancecmd: string;
}

export type Theme = 'deep-blue' | 'dark-grey' | 'emerald';
export type Language = 'en' | 'vi';

interface BMSStore {
  data: BMSData;
  connected: boolean;
  history: BMSData[];
  theme: Theme;
  language: Language;
  updateData: (newData: Partial<BMSData>) => void;
  setConnected: (status: boolean) => void;
  setTheme: (theme: Theme) => void;
  setLanguage: (lang: Language) => void;
  clearHistory: () => void;
}

export const useBMSStore = create<BMSStore>((set) => ({
  data: {
    timestamp: 0,
    temp: 0,
    voltages: [0, 0, 0, 0, 0, 0], // Default 6 cells
    balancing: 0,
    balancecmd: "0",
  },
  connected: false,
  history: [],
  theme: 'deep-blue',
  language: 'vi',
  updateData: (newData) => set((state) => {
    const updatedData = { ...state.data, ...newData };
    let updatedHistory = state.history;
    
    // Chỉ thêm vào history khi có timestamp mới thực sự
    if (newData.timestamp && newData.timestamp !== state.data.timestamp) {
      updatedHistory = [...state.history, updatedData as BMSData].slice(-50); // Lưu tối đa 50 điểm
    }
    
    return {
      data: updatedData,
      history: updatedHistory,
    };
  }),
  setConnected: (status) => set({ connected: status }),
  setTheme: (theme) => set({ theme }),
  setLanguage: (lang) => set({ language: lang }),
  clearHistory: () => set({ history: [] }),
}));
