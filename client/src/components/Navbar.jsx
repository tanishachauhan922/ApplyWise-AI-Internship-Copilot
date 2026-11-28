import React, { useState } from 'react';
import { Key, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApiKey } from '../context/ApiKeyContext';
import ApiKeyModal from './ApiKeyModal';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { hasKey } = useApiKey();
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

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
          {/* Gemini API Key button */}
          <button
            onClick={() => setIsKeyModalOpen(true)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition ${
              hasKey
                ? 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${hasKey ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span className="hidden sm:inline">{hasKey ? 'Gemini Connected' : 'Set Gemini Key'}</span>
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

      <ApiKeyModal isOpen={isKeyModalOpen} onClose={() => setIsKeyModalOpen(false)} />
    </>
  );
};

export default Navbar;
