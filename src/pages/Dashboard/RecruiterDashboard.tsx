import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../../hooks/useAuth';
import { formatDistanceToNow } from 'date-fns';
import { 
  Users, 
  Briefcase, 
  TrendingUp, 
  Calendar, 
  Phone, 
  Clock,
  ArrowUpRight,
  MoreHorizontal,
  Plus
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { cn } from '../../lib/utils';
import { collection, query, where, orderBy, limit, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { UserRole } from '../../types';
import { Link } from 'react-router-dom';
import ScheduleActivityModal from '../../components/Schedule/ScheduleActivityModal';
import { Activity, ActivityStatus, ActivityType } from '../../types';
import { format } from 'date-fns';

const pipelineData = [
  { stage: 'New', count: 45, color: '#F5F5F0' },
  { stage: 'Screen', count: 32, color: '#E4E3E0' },
  { stage: 'Interview', count: 18, color: '#F27D26' },
  { stage: 'Offer', count: 8, color: '#1A1A1A' },
  { stage: 'Hired', count: 12, color: '#10B981' },
];

const activityData = [
  { name: 'Mon', value: 12 },
  { name: 'Tue', value: 19 },
  { name: 'Wed', value: 15 },
  { name: 'Thu', value: 22 },
  { name: 'Fri', value: 30 },
  { name: 'Sat', value: 10 },
  { name: 'Sun', value: 8 },
];

export default function RecruiterDashboard() {
  const { user, profile } = useAuth();
  const [recentCandidates, setRecentCandidates] = useState<any[]>([]);
  const [todayActivities, setTodayActivities] = useState<Activity[]>([]);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [stats, setStats] = useState({
    activeCandidates: 0,
    openJobs: 0,
    interviewsToday: '0/0',
    callsToday: '0/0'
  });
  const [pipeline, setPipeline] = useState([
    { stage: 'New', count: 0, color: '#F5F5F0' },
    { stage: 'Screen', count: 0, color: '#E4E3E0' },
    { stage: 'Interview', count: 0, color: '#F27D26' },
    { stage: 'Offer', count: 0, color: '#1A1A1A' },
    { stage: 'Hired', count: 0, color: '#10B981' },
  ]);

  useEffect(() => {
    if (!user || !profile) return;

    // Fetch Candidates and Pipeline
    let q;
    if (profile.role === UserRole.RECRUITER) {
      q = query(
        collection(db, 'candidates'),
        where('createdBy', '==', user.uid),
        orderBy('updatedAt', 'desc')
      );
    } else {
      q = query(
        collection(db, 'candidates'),
        orderBy('updatedAt', 'desc')
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecentCandidates(data.slice(0, 3));
      
      // Calculate Pipeline stats
      const counts = { New: 0, Screen: 0, Interview: 0, Offer: 0, Hired: 0 };
      data.forEach((c: any) => {
        const stage = c.stage || 'New';
        if (counts.hasOwnProperty(stage)) {
          (counts as any)[stage]++;
        }
      });
      
      setPipeline(prev => prev.map(p => ({ ...p, count: (counts as any)[p.stage] || 0 })));
      setStats(prev => ({ ...prev, activeCandidates: data.length }));
    });

    // Fetch Today's Activities
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let activityQ;
    if (profile.role === UserRole.RECRUITER) {
      activityQ = query(
        collection(db, 'activities'),
        where('createdBy', '==', user.uid),
        where('scheduledAt', '>=', today),
        where('scheduledAt', '<', tomorrow),
        orderBy('scheduledAt', 'asc')
      );
    } else {
      activityQ = query(
        collection(db, 'activities'),
        where('scheduledAt', '>=', today),
        where('scheduledAt', '<', tomorrow),
        orderBy('scheduledAt', 'asc')
      );
    }

    const unsubActivities = onSnapshot(activityQ, (snapshot) => {
      const acts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Activity));
      setTodayActivities(acts);
      
      // Calculate Interview Stats
      const totalInterviews = acts.filter(a => a.type === ActivityType.INTERVIEW).length;
      const completedInterviews = acts.filter(a => a.type === ActivityType.INTERVIEW && a.status === ActivityStatus.COMPLETED).length;
      
      // Calculate Call Stats
      const totalCalls = acts.filter(a => a.type === ActivityType.CALL || a.type === ActivityType.FOLLOWUP_CALL).length;
      const completedCalls = acts.filter(a => (a.type === ActivityType.CALL || a.type === ActivityType.FOLLOWUP_CALL) && a.status === ActivityStatus.COMPLETED).length;

      setStats(prev => ({ 
        ...prev, 
        interviewsToday: `${completedInterviews}/${totalInterviews}`,
        callsToday: `${completedCalls}/${totalCalls}`
      }));
    });

    // Fetch Jobs count
    const jobsQ = query(collection(db, 'jobs'), where('status', '==', 'Open'));
    getDocs(jobsQ).then(snap => {
      setStats(prev => ({ ...prev, openJobs: snap.size }));
    });

    return () => {
      unsubscribe();
      unsubActivities();
    };
  }, [user, profile]);

  const isHR = profile?.role === UserRole.HR_MANAGER;

  return (
    <div className="space-y-10">
      <ScheduleActivityModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        defaultDate={new Date()}
      />
      {/* Header Section */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-3xl italic text-[#1A1A1A]">Welcome back, {profile?.displayName?.split(' ')[0]}</h2>
          <p className="mt-1 text-sm text-[#1A1A1A]/60">
            {isHR 
              ? "Overseeing the organization's talent growth." 
              : "Here's what's happening with your pipeline today."
            }
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-[#E4E3E0] bg-white px-4 py-2 text-xs font-bold tracking-wider text-[#1A1A1A]/40 uppercase">
            <Clock size={14} />
            Updated just now
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          label={isHR ? "Total Candidates" : "Active Candidates"} 
          value={stats.activeCandidates.toString()} 
          change="+0%" 
          color="bg-[#1A1A1A]"
          icon={<Users className="text-white" size={24} />} 
        />
        <StatCard 
          label="Open Positions" 
          value={stats.openJobs.toString()} 
          change="+2" 
          color="bg-[#F27D26]"
          icon={<Briefcase className="text-white" size={24} />} 
        />
        <StatCard 
          label="Interviews Today" 
          value={stats.interviewsToday} 
          change="On track" 
          color="bg-blue-600"
          icon={<Calendar className="text-white" size={24} />} 
        />
        <StatCard 
          label="Calls Today" 
          value={stats.callsToday} 
          change="Active" 
          color="bg-emerald-500"
          icon={<Phone className="text-white" size={24} />} 
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        {/* Pipeline Chart */}
        <div className={cn(isHR ? "lg:col-span-3" : "lg:col-span-2")}>
          <SectionHeader title={isHR ? "Organization Pipeline" : "My Pipeline Overview"} subtitle="Applications by stage" />
          <div className="mt-6 h-[400px] min-h-[300px] w-full rounded-[32px] bg-white p-8 shadow-sm ring-1 ring-black/5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipeline}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F5F0" />
                <XAxis 
                  dataKey="stage" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#1A1A1A', fontSize: 12, fontWeight: 500 }}
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  cursor={{ fill: '#F5F5F0', radius: 8 }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="count" radius={[8, 8, 8, 8]} barSize={60}>
                  {pipeline.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Today's Actions - Hidden for HR Manager */}
        {!isHR && (
          <div className="flex flex-col gap-6">
            <SectionHeader title="Today's Actions" subtitle="Priority items for you" />
            <div className="flex flex-1 flex-col gap-4">
              {todayActivities.length === 0 ? (
                <div className="flex h-32 items-center justify-center rounded-2xl border-2 border-dashed border-[#E4E3E0] text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/20">
                  No actions for today
                </div>
              ) : (
                todayActivities.map((activity) => (
                  <ActionItem 
                    key={activity.id}
                    icon={activity.type === ActivityType.INTERVIEW ? <Calendar size={18} /> : <Phone size={18} />} 
                    label={`${activity.type}: ${activity.candidateName}`} 
                    time={format(activity.scheduledAt.toDate(), 'h:mm a')} 
                    type={activity.type} 
                    priority={activity.type === ActivityType.INTERVIEW ? ("high" as const) : ("medium" as const)}
                    status={activity.status}
                  />
                ))
              )}
              <button 
                onClick={() => setIsScheduleModalOpen(true)}
                className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E4E3E0] py-4 text-sm font-bold text-[#1A1A1A]/40 transition-colors hover:border-[#1A1A1A]/20 hover:text-[#1A1A1A]/60"
              >
                <Plus size={16} />
                Add Action
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Grid */}
      <div className={cn(
        "grid grid-cols-1 gap-10",
        profile?.role !== UserRole.RECRUITER ? "lg:grid-cols-2" : "lg:grid-cols-1"
      )}>
         {/* Recent Candidates */}
         <div>
            <SectionHeader title="Recently Active" subtitle="Last candidate updates" />
            <div className="mt-6 space-y-4">
              {recentCandidates.length === 0 ? (
                <div className="flex h-32 items-center justify-center rounded-2xl border-2 border-dashed border-[#E4E3E0] text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/20">
                  No recent activity
                </div>
              ) : recentCandidates.map((c) => (
                <Link to={`/candidates/${c.id}`} key={c.id} className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm transition-transform hover:scale-[1.01] hover:shadow-md ring-1 ring-black/5">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-xl bg-[#F5F5F0] flex items-center justify-center font-bold text-[#1A1A1A]/40">
                      {c.firstName?.[0] || '?'}{c.lastName?.[0] || ''}
                    </div>
                    <div>
                      <p className="font-bold">{c.firstName} {c.lastName}</p>
                      <div className="flex items-center gap-2 text-xs text-[#1A1A1A]/40">
                        <span className="truncate max-w-[100px]">{c.currentTitle || 'No Title'}</span>
                        <span>•</span>
                        <span>
                          {c.updatedAt ? 
                            formatDistanceToNow(c.updatedAt.toDate(), { addSuffix: true }) : 
                            c.createdAt ? 
                            formatDistanceToNow(c.createdAt.toDate(), { addSuffix: true }) : 
                            'Just now'
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={cn(
                      "inline-block rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider",
                      c.stage === 'Hired' ? "bg-emerald-100 text-emerald-600" :
                      c.stage === 'Offer' ? "bg-[#1A1A1A] text-white" : "bg-[#F5F5F0] text-[#1A1A1A]/60"
                    )}>
                      {c.stage || 'New'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
         </div>

         {/* Weekly Performance - Hidden for Recruiters */}
         {profile?.role !== UserRole.RECRUITER && (
           <div>
              <SectionHeader title="Team Performance" subtitle="Weekly activity overview" />
              <div className="mt-6 rounded-[32px] bg-white p-8 shadow-sm ring-1 ring-black/5">
                <div className="flex items-end gap-2 h-40">
                    {activityData.map((d) => (
                      <div key={d.name} className="flex-1 flex flex-col items-center gap-2 h-full">
                        <div className="w-full flex-1 bg-[#F5F5F0] rounded-lg relative overflow-hidden group">
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: `${(d.value / 30) * 100}%` }}
                            className="absolute bottom-0 w-full bg-[#1A1A1A] transition-all group-hover:bg-[#F27D26]"
                          />
                        </div>
                        <span className="text-[10px] font-bold text-[#1A1A1A]/40 uppercase tracking-tighter">{d.name}</span>
                      </div>
                    ))}
                </div>
              </div>
           </div>
         )}
      </div>
    </div>
  );
}

function StatCard({ label, value, change, icon, color }: { label: string, value: string, change: string, icon: React.ReactNode, color: string }) {
  return (
    <div className="relative overflow-hidden rounded-[32px] bg-white p-6 shadow-sm ring-1 ring-black/5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/40">{label}</p>
        <div className={cn("rounded-2xl p-2", color)}>
          {icon}
        </div>
      </div>
      <div className="mt-4 flex items-end justify-between">
        <p className="text-3xl font-bold">{value}</p>
        <span className={cn(
          "flex items-center gap-1 text-xs font-bold",
          change.startsWith('+') ? "text-emerald-500" : change.startsWith('-') ? "text-rose-500" : "text-blue-500"
        )}>
          {change}
          <ArrowUpRight size={14} />
        </span>
      </div>
    </div>
  );
}

interface ActionItemProps {
  key?: React.Key;
  icon: React.ReactNode;
  label: string;
  time: string;
  type: string;
  priority: 'high' | 'medium' | 'low';
  status?: string;
}

const ActionItem: React.FC<ActionItemProps> = ({ icon, label, time, type, priority, status }) => {
  return (
    <div className="group flex items-start gap-4 rounded-[24px] bg-white p-5 shadow-sm transition-all hover:bg-[#1A1A1A] hover:text-white ring-1 ring-black/5">
      <div className={cn(
        "rounded-xl p-2.5",
        priority === 'high' ? "bg-rose-100 text-rose-600" : priority === 'medium' ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600",
        "group-hover:bg-white/10 group-hover:text-white"
      )}>
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-bold">{label}</p>
        <div className="mt-1 flex items-center gap-3 text-xs opacity-60">
          <span>{time}</span>
          <span>•</span>
          <span>{type}</span>
          {status && (
            <>
              <span>•</span>
              <span className={cn(
                "font-bold uppercase tracking-tighter",
                status === 'Completed' ? "text-emerald-500" : "text-amber-500"
              )}>{status}</span>
            </>
          )}
        </div>
      </div>
      <button className="opacity-0 transition-opacity group-hover:opacity-60">
        <MoreHorizontal size={18} />
      </button>
    </div>
  );
};

function SectionHeader({ title, subtitle }: { title: string, subtitle: string }) {
  return (
    <div>
      <h3 className="text-xl font-bold tracking-tight">{title}</h3>
      <p className="text-xs text-[#1A1A1A]/40 uppercase font-bold tracking-widest mt-1">{subtitle}</p>
    </div>
  );
}
