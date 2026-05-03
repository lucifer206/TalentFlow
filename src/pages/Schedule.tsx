import React, { useState, useEffect } from 'react';
import Shell from '../components/Layout/Shell';
import { db } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  updateDoc,
  doc 
} from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
import { Activity, ActivityStatus, ActivityType, UserRole } from '../types';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  CheckCircle2, 
  Circle, 
  Phone, 
  Video, 
  Plus,
  Filter,
  ChevronRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import ScheduleActivityModal from '../components/Schedule/ScheduleActivityModal';
import { format } from 'date-fns';

export default function SchedulePage() {
  const { user, profile } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [filterStatus, setFilterStatus] = useState<ActivityStatus>(ActivityStatus.SCHEDULED);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !profile) return;

    let q;
    const baseQuery = collection(db, 'activities');
    
    if (profile.role === UserRole.RECRUITER) {
      q = query(
        baseQuery,
        where('createdBy', '==', user.uid),
        where('status', '==', filterStatus),
        orderBy('scheduledAt', 'asc')
      );
    } else {
      q = query(
        baseQuery,
        where('status', '==', filterStatus),
        orderBy('scheduledAt', 'asc')
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setActivities(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Activity)));
      setLoading(false);
    }, (err) => {
      console.error("Error fetching activities:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, profile, filterStatus]);

  const toggleStatus = async (activity: Activity) => {
    try {
      const newStatus = activity.status === ActivityStatus.SCHEDULED 
        ? ActivityStatus.COMPLETED 
        : ActivityStatus.SCHEDULED;
      
      await updateDoc(doc(db, 'activities', activity.id), {
        status: newStatus,
        updatedAt: new Date()
      });
    } catch (err) {
      console.error("Error updating activity status:", err);
    }
  };

  const getIcon = (type: ActivityType) => {
    switch (type) {
      case ActivityType.CALL:
      case ActivityType.FOLLOWUP_CALL:
        return <Phone size={18} />;
      case ActivityType.INTERVIEW:
        return <Video size={18} />;
      default:
        return <CalendarIcon size={18} />;
    }
  };

  return (
    <Shell>
      <div className="space-y-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-serif text-3xl italic text-[#1A1A1A]">Schedule</h2>
            <p className="mt-1 text-sm text-[#1A1A1A]/60">Manage your upcoming calls and interviews.</p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 rounded-full bg-[#1A1A1A] px-6 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
          >
            <Plus size={18} />
            Schedule Activity
          </button>
        </div>

        <div className="flex items-center justify-between overflow-x-auto rounded-[32px] bg-white p-2 shadow-sm ring-1 ring-black/5">
          <div className="flex p-1">
            {[ActivityStatus.SCHEDULED, ActivityStatus.COMPLETED].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={cn(
                  "rounded-2xl px-6 py-2.5 text-xs font-bold uppercase tracking-wider transition-all",
                  filterStatus === status 
                    ? "bg-[#1A1A1A] text-white shadow-lg" 
                    : "text-[#1A1A1A]/40 hover:bg-[#F5F5F0]"
                )}
              >
                {status}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 pr-4">
            <Filter size={16} className="text-[#1A1A1A]/40" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Status Filter</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1A1A1A] border-t-transparent" />
            </div>
          ) : activities.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-[40px] border-2 border-dashed border-[#E4E3E0] bg-white text-[#1A1A1A]/40">
              <CalendarIcon size={48} strokeWidth={1} />
              <p className="mt-4 font-bold uppercase tracking-widest text-sm">No {filterStatus.toLowerCase()} activities found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => (
                <div 
                  key={activity.id}
                  className="group flex items-center justify-between rounded-[32px] bg-white p-6 shadow-sm ring-1 ring-black/5 transition-all hover:shadow-md"
                >
                  <div className="flex items-center gap-6">
                    <button 
                      onClick={() => toggleStatus(activity)}
                      className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-2xl transition-all",
                        activity.status === ActivityStatus.COMPLETED 
                          ? "bg-emerald-100 text-emerald-600" 
                          : "bg-[#F5F5F0] text-[#1A1A1A]/20 hover:bg-[#1A1A1A] hover:text-white"
                      )}
                    >
                      {activity.status === ActivityStatus.COMPLETED ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                    </button>

                    <div>
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                          activity.type === ActivityType.INTERVIEW ? "bg-[#1A1A1A] text-white" : "bg-[#F27D26] text-white"
                        )}>
                          {activity.type}
                        </span>
                        <h4 className="font-bold text-[#1A1A1A]">{activity.candidateName}</h4>
                      </div>
                      <div className="mt-1 flex items-center gap-4 text-xs text-[#1A1A1A]/40">
                        <div className="flex items-center gap-1">
                          <CalendarIcon size={14} />
                          <span>{format(activity.scheduledAt.toDate(), 'MMMM d, yyyy')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          <span>{format(activity.scheduledAt.toDate(), 'h:mm a')}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="hidden text-right sm:block">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/20">Candidate Email</p>
                      <p className="text-xs font-medium text-[#1A1A1A]/60">{activity.candidateEmail}</p>
                    </div>
                    <div className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-2xl",
                      activity.type === ActivityType.INTERVIEW ? "bg-blue-50 text-blue-600" : "bg-amber-50 text-amber-600"
                    )}>
                      {getIcon(activity.type)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ScheduleActivityModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </Shell>
  );
}
