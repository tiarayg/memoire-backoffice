import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#F6F0E7] flex flex-col items-center justify-center p-6 relative">
      <h1 className="font-serif text-3xl font-medium text-[#292747]">
        Dashboard
      </h1>

      <button
        type="button"
        onClick={logout}
        className="mt-6 px-4 py-2 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] text-xs font-medium text-[#64617E] hover:text-[#292747] flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        <LogOut className="w-3.5 h-3.5" /> Keluar
      </button>
    </div>
  );
};

