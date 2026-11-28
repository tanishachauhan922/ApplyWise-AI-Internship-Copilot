import React, { useEffect, useState } from 'react';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import UsageModal from './UsageModal';
import api from '../api/client';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    const loadUsage = async () => {
      try {
        const response = await api.get('/auth/usage');
        setUsage(response.data);
      } catch (error) {
        setUsage(null);
      }
    };

    loadUsage();
  }, [isUsageModalOpen]);

  const used = usage?.used ?? 0;
  const limit = usage?.limit ?? 50;
  const usageLabel = usage ? `${used} / ${limit} used` : 'Usage';

  return (
    <>
      <header className="h-14 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 md:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs tracking-tight shadow-sm">
              AW
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-sm tracking-tight text-slate-900">ApplyWise</span>
              <span className="hidden sm:inline-block text-[11px] font-medium text-slate-400">
                / Candidate Hub
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Monthly usage */}
          <button
            onClick={() => setIsUsageModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span className="hidden sm:inline">{usageLabel}</span>
          </button>

          {/* User profile & Logout */}
          <div className="flex items-center gap-2.5 pl-2.5 border-l border-slate-200">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-medium text-slate-800 leading-tight">{user?.name || 'Candidate'}</span>
              <span className="text-[11px] text-slate-400 leading-tight">{user?.email}</span>
            </div>

            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-semibold text-xs">
              {user?.name ? user.name[0].toUpperCase() : 'U'}
            </div>

            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <UsageModal
        isOpen={isUsageModalOpen}
        onClose={() => setIsUsageModalOpen(false)}
        usage={usage}
      />
    </>
  );
};

export default Navbar;
