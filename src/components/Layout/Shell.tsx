import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  Users, 
  Search, 
  Plus, 
  LogOut, 
  Bell, 
  ChevronRight,
  Menu,
  X,
  User as UserIcon,
  LayoutDashboard,
  Calendar,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import CreateCandidateModal from '../Candidates/CreateCandidateModal';
import ScheduleActivityModal from '../Schedule/ScheduleActivityModal';

export default function Shell({ children }: { children: React.ReactNode }) {
  const { profile, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Candidates', path: '/candidates', icon: Users },
    { name: 'Jobs', path: '/jobs', icon: Briefcase },
    { name: 'Schedule', path: '/schedule', icon: Calendar },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F0]">
      {/* Modals */}
      <CreateCandidateModal 
        isOpen={isCandidateModalOpen} 
        onClose={() => setIsCandidateModalOpen(false)} 
      />
      <ScheduleActivityModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
      />

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <>
          <div 
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm lg:hidden"
          />
          <aside
            className="fixed inset-y-0 left-0 z-50 w-72 bg-[#1A1A1A] text-white shadow-2xl lg:hidden"
          >
            <SidebarContent items={navItems} onClose={() => setSidebarOpen(false)} />
          </aside>
        </>
      )}

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 bg-[#1A1A1A] text-white lg:block">
        <SidebarContent items={navItems} />
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-72">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#E4E3E0] bg-white/80 px-8 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="rounded-full p-2 hover:bg-[#F5F5F0] lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="relative hidden items-center lg:flex">
              <Search className="absolute left-3 text-[#1A1A1A]/40" size={18} />
              <input 
                type="text" 
                placeholder="Search candidates, jobs..." 
                autoComplete="off"
                className="h-10 w-96 rounded-full bg-[#F5F5F0] pl-10 pr-4 text-sm outline-none transition-all focus:ring-2 focus:ring-[#1A1A1A]/10"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative">
              <button 
                onClick={() => setQuickCreateOpen(!quickCreateOpen)}
                className="flex items-center gap-2 rounded-full bg-[#1A1A1A] px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">Quick Create</span>
              </button>

              <AnimatePresence>
                {quickCreateOpen && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setQuickCreateOpen(false)}
                      className="fixed inset-0 z-40"
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 z-50 w-56 origin-top-right rounded-3xl bg-white p-2 shadow-xl ring-1 ring-black/5"
                    >
                      <button
                        onClick={() => {
                          setIsCandidateModalOpen(true);
                          setQuickCreateOpen(false);
                        }}
                        className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold text-[#1A1A1A]/60 transition-colors hover:bg-[#F5F5F0] hover:text-[#1A1A1A]"
                      >
                        <Users size={18} />
                        Create Candidate
                      </button>
                      <button
                        onClick={() => {
                          setIsScheduleModalOpen(true);
                          setQuickCreateOpen(false);
                        }}
                        className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold text-[#1A1A1A]/60 transition-colors hover:bg-[#F5F5F0] hover:text-[#1A1A1A]"
                      >
                        <Calendar size={18} />
                        Schedule Activity
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
            
            <div className="flex items-center gap-3 border-l border-[#E4E3E0] pl-6">
              <button className="relative rounded-full p-2 text-[#1A1A1A]/60 hover:bg-[#F5F5F0]">
                <Bell size={20} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#F27D26]" />
              </button>
              <div className="h-10 w-10 overflow-hidden rounded-full border border-[#E4E3E0] bg-[#F5F5F0]">
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt="" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#1A1A1A]/40">
                    <UserIcon size={20} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Content Container */}
        <main className="p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({ items, onClose }: { items: any[], onClose?: () => void }) {
  const { logout, profile } = useAuth();
  
  return (
    <div className="flex h-full flex-col p-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#F27D26] to-[#FF4E00] text-white">
            <BarChart3 size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight">TalentFlow</span>
        </div>
        {onClose && (
          <button onClick={onClose} className="rounded-full p-2 hover:bg-white/10 lg:hidden">
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="mt-12 flex-1 space-y-2">
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onClose}
            className={({ isActive }) => cn(
              "flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition-all",
              isActive 
                ? "bg-white text-[#1A1A1A]" 
                : "text-white/60 hover:bg-white/5 hover:text-white"
            )}
          >
            <item.icon size={20} />
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-white/10 pt-8">
        <div className="mb-4 flex items-center gap-3 px-4">
          <div className="flex-1 truncate">
            <p className="truncate text-sm font-semibold">{profile?.displayName}</p>
            <p className="truncate text-xs text-white/40">{profile?.role}</p>
          </div>
        </div>
        <button 
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium text-white/60 transition-all hover:bg-white/5 hover:text-white"
        >
          <LogOut size={20} />
          Sign Out
        </button>
      </div>
    </div>
  );
}
