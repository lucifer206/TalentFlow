import React, { useState, useEffect } from 'react';
import { X, Calendar as CalendarIcon, Clock, User, Phone, Video } from 'lucide-react';
import { db } from '../../lib/firebase';
import { 
  collection, 
  addDoc, 
  serverTimestamp, 
  query, 
  where, 
  getDocs,
  orderBy 
} from 'firebase/firestore';
import { useAuth } from '../../hooks/useAuth';
import { ActivityType, ActivityStatus, Candidate, UserRole } from '../../types';
import { cn } from '../../lib/utils';

interface ScheduleActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDate?: Date;
}

export default function ScheduleActivityModal({ isOpen, onClose, defaultDate }: ScheduleActivityModalProps) {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [fetchingCandidates, setFetchingCandidates] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    type: ActivityType.CALL,
    candidateId: '',
    date: defaultDate ? defaultDate.toISOString().split('T')[0] : '',
    time: defaultDate ? defaultDate.toTimeString().split(' ')[0].substring(0, 5) : '',
  });

  useEffect(() => {
    if (isOpen) {
      if (defaultDate) {
        setFormData(prev => ({
          ...prev,
          date: defaultDate.toISOString().split('T')[0],
          time: defaultDate.toTimeString().split(' ')[0].substring(0, 5),
        }));
      }

      const fetchCandidates = async () => {
        if (!user || !profile) return;
        setFetchingCandidates(true);
        try {
          let q;
          if (profile.role === UserRole.RECRUITER) {
            q = query(
              collection(db, 'candidates'), 
              where('createdBy', '==', user.uid),
              orderBy('firstName', 'asc')
            );
          } else {
            q = query(
              collection(db, 'candidates'),
              orderBy('firstName', 'asc')
            );
          }
          const snapshot = await getDocs(q);
          setCandidates(snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) } as Candidate)));
        } catch (err) {
          console.error("Error fetching candidates:", err);
          setError("Failed to load candidates.");
        } finally {
          setFetchingCandidates(false);
        }
      };

      fetchCandidates();
    }
  }, [isOpen, user, profile, defaultDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!formData.candidateId) {
      setError("Please select a candidate.");
      return;
    }

    if (!formData.date || !formData.time) {
      setError("Please select date and time.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const selectedCandidate = candidates.find(c => c.id === formData.candidateId);
      const scheduledAt = new Date(`${formData.date}T${formData.time}`);

      await addDoc(collection(db, 'activities'), {
        type: formData.type,
        status: ActivityStatus.SCHEDULED,
        candidateId: formData.candidateId,
        candidateName: selectedCandidate ? `${selectedCandidate.firstName} ${selectedCandidate.lastName}` : 'Unknown',
        candidateEmail: selectedCandidate?.email || '',
        scheduledAt: scheduledAt,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Special logic for Interview: In a real app, we would send a Gmail invite here.
      if (formData.type === ActivityType.INTERVIEW) {
        console.log(`Sending Gmail invite to ${selectedCandidate?.email} for interview at ${scheduledAt}`);
        // This is where real integration code would go.
      }

      onClose();
    } catch (err) {
      console.error("Error scheduling activity:", err);
      setError("Failed to schedule activity. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-[#1A1A1A]/40 backdrop-blur-md"
      />
      
      <div className="relative w-full max-w-lg overflow-hidden rounded-[40px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E4E3E0] p-8">
          <div>
            <h3 className="text-2xl font-bold tracking-tight">Schedule Activity</h3>
            <p className="text-sm text-[#1A1A1A]/40">Set up a call or interview with a candidate.</p>
          </div>
          <button 
            onClick={onClose}
            className="rounded-full bg-[#F5F5F0] p-2 transition-colors hover:bg-[#E4E3E0]"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8">
          {error && (
            <div className="mb-6 rounded-2xl bg-rose-50 p-4 text-sm font-medium text-rose-600 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/40">Activity Type</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: ActivityType.CALL, label: 'Call', icon: Phone },
                  { value: ActivityType.FOLLOWUP_CALL, label: 'Followup', icon: Phone },
                  { value: ActivityType.INTERVIEW, label: 'Interview', icon: Video },
                ].map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: type.value })}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-2xl p-4 transition-all border-2",
                      formData.type === type.value 
                        ? "border-[#1A1A1A] bg-[#1A1A1A] text-white shadow-lg" 
                        : "border-[#F5F5F0] bg-[#F5F5F0] text-[#1A1A1A]/60 hover:bg-[#E4E3E0]"
                    )}
                  >
                    <type.icon size={20} />
                    <span className="text-xs font-bold">{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/40">Select Candidate</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1A1A1A]/40" size={20} />
                <select
                  required
                  value={formData.candidateId}
                  onChange={(e) => setFormData({ ...formData, candidateId: e.target.value })}
                  className="h-14 w-full appearance-none rounded-2xl bg-[#F5F5F0] pl-12 pr-4 font-medium outline-none transition-all focus:ring-2 focus:ring-[#1A1A1A]/10"
                  disabled={fetchingCandidates}
                >
                  <option value="">Select a candidate...</option>
                  {candidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.firstName} {candidate.lastName} - {candidate.currentTitle}
                    </option>
                  ))}
                </select>
                {fetchingCandidates && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#1A1A1A] border-t-transparent" />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/40">Date</label>
                <div className="relative">
                  <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1A1A1A]/40" size={20} />
                  <input
                    required
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="h-14 w-full rounded-2xl bg-[#F5F5F0] pl-12 pr-4 font-medium outline-none transition-all focus:ring-2 focus:ring-[#1A1A1A]/10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/40">Time</label>
                <div className="relative">
                  <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1A1A1A]/40" size={20} />
                  <input
                    required
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="h-14 w-full rounded-2xl bg-[#F5F5F0] pl-12 pr-4 font-medium outline-none transition-all focus:ring-2 focus:ring-[#1A1A1A]/10"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10">
            <button
              type="submit"
              disabled={loading || fetchingCandidates}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1A1A1A] py-4 text-lg font-bold text-white transition-all hover:opacity-90 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Scheduling...
                </>
              ) : (
                'Save Activity'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
