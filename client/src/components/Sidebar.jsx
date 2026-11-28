import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Search,
  MessageSquare,
  Briefcase,
} from 'lucide-react';

const navigationItems = [
  {
    name: 'Overview',
    path: '/',
    icon: LayoutDashboard,
  },
  {
    name: 'Resumes',
    path: '/resumes',
    icon: FileText,
  },
  {
    name: 'Job Matcher',
    path: '/analyzer',
    icon: Search,
  },
  {
    name: 'Interview Prep',
    path: '/interview',
    icon: MessageSquare,
  },
  {
    name: 'Application Tracker',
    path: '/tracker',
    icon: Briefcase,
  },
];

export const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-xs md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed md:sticky top-14 z-40 h-[calc(100vh-3.5rem)] w-56 border-r border-slate-200 bg-white flex flex-col justify-between p-3 transition-transform duration-150 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-4">
          <nav className="space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                      isActive
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 text-slate-500" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-[11px] text-slate-500 space-y-1">
          <p className="font-semibold text-slate-700">Quick Tip</p>
          <p className="leading-relaxed">Keep your master PDF updated in Resumes for accurate JD matching.</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
