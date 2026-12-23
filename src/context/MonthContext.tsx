import React, { createContext, useContext, useState } from 'react';

interface MonthContextValue {
  month: number;
  year: number;
  setMonthYear: (month: number, year: number) => void;
  prevMonth: () => void;
  nextMonth: () => void;
}

const MonthContext = createContext<MonthContextValue | undefined>(undefined);

export function MonthProvider({ children }: { children: React.ReactNode }) {
  const now = new Date();
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [year, setYear] = useState<number>(now.getFullYear());

  const setMonthYear = (m: number, y: number) => {
    setMonth(m);
    setYear(y);
  };

  const prevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <MonthContext.Provider value={{ month, year, setMonthYear, prevMonth, nextMonth }}>
      {children}
    </MonthContext.Provider>
  );
}

export function useMonth() {
  const ctx = useContext(MonthContext);
  if (!ctx) throw new Error('useMonth must be used within MonthProvider');
  return ctx;
}
