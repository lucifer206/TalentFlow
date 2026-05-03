import React from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types';
import { Briefcase, ShieldCheck, LogOut } from 'lucide-react';

import { useNavigate, Navigate } from 'react-router-dom';

export default function RoleSelection() {
  const { setRole, logout, user, profile } = useAuth();
  const navigate = useNavigate();

  if (profile?.role) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleRoleSelect = async (role: UserRole) => {
    try {
      await setRole(role);
      navigate('/dashboard');
    } catch (error) {
      console.error("Failed to set role:", error);
    }
  };

  const selectionCards = [
    {
      role: UserRole.RECRUITER,
      title: 'Recruiter',
      description: 'Manage candidates, track applications, and source talent.',
      icon: <Briefcase className="h-8 w-8 text-[#F27D26]" />,
      bgColor: 'bg-orange-50',
    },
    {
      role: UserRole.HR_MANAGER,
      title: 'HR Manager',
      description: 'Overview team metrics, manage job descriptions, and approve hires.',
      icon: <ShieldCheck className="h-8 w-8 text-emerald-600" />,
      bgColor: 'bg-emerald-50',
    }
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F5F0] p-6">
      <div className="w-full max-w-4xl">
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-[#1A1A1A]">Welcome to TalentFlow</h1>
          <p className="mt-4 text-lg text-[#1A1A1A]/60">Select your role to get started with your workspace.</p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {selectionCards.map((card, idx) => (
            <motion.button
              key={card.role}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              onClick={() => handleRoleSelect(card.role as UserRole)}
              className="group flex flex-col items-center rounded-[40px] bg-white p-10 text-center shadow-xl shadow-black/5 transition-all hover:scale-[1.02] hover:shadow-2xl"
            >
              <div className={`mb-8 flex h-20 w-20 items-center justify-center rounded-[32px] ${card.bgColor} ring-1 ring-black/5`}>
                {card.icon}
              </div>
              <h3 className="mb-4 text-2xl font-bold text-[#1A1A1A]">{card.title}</h3>
              <p className="mb-8 leading-relaxed text-[#1A1A1A]/60">{card.description}</p>
              <div className="mt-auto flex h-14 w-full items-center justify-center rounded-full bg-[#1A1A1A] font-bold text-white transition-colors group-hover:bg-[#F27D26]">
                Enter as {card.title}
              </div>
            </motion.button>
          ))}
        </div>

        <div className="mt-12 flex items-center justify-center gap-4 text-sm text-[#1A1A1A]/40">
          <span>Logged in as <span className="font-bold text-[#1A1A1A]">{user?.email}</span></span>
          <span>•</span>
          <button onClick={logout} className="flex items-center gap-1 font-bold text-[#1A1A1A] hover:text-[#F27D26]">
            <LogOut size={14} />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
