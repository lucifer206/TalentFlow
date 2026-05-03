import React, { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  doc, 
  updateDoc,
  getDocs
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Candidate, ApplicationStage, ApplicationStatus, UserRole } from '../../types';
import { 
  Search, 
  Filter, 
  MoreVertical, 
  Mail, 
  Phone, 
  Linkedin, 
  Calendar,
  Clock,
  ChevronRight,
  UserPlus,
  Users
} from 'lucide-react';
import { cn, handleFirestoreError, OperationType } from '../../lib/utils';
import { useAuth } from '../../hooks/useAuth';
import { Link, useSearchParams } from 'react-router-dom';
import CreateCandidateModal from '../../components/Candidates/CreateCandidateModal';

export default function CandidateList() {
  const { user, profile } = useAuth();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [selectedRecruiter, setSelectedRecruiter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const isCreateModalOpen = searchParams.get('create') === 'true';

  useEffect(() => {
    if (profile?.role === UserRole.HR_MANAGER) {
      const q = query(collection(db, 'users'), where('role', '==', UserRole.RECRUITER));
      getDocs(q).then(snap => {
        setRecruiters(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
    }
  }, [profile]);

  useEffect(() => {
    if (!user || !profile) return;

    let q;
    if (profile.role === UserRole.RECRUITER) {
      q = query(
        collection(db, 'candidates'),
        where('createdBy', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
    } else {
      if (selectedRecruiter !== 'all') {
        q = query(
          collection(db, 'candidates'),
          where('createdBy', '==', selectedRecruiter),
          orderBy('createdAt', 'desc')
        );
      } else {
        q = query(
          collection(db, 'candidates'),
          orderBy('createdAt', 'desc')
        );
      }
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCandidates(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'candidates');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, profile, selectedRecruiter]);

  const filteredCandidates = candidates.filter(c => 
    `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.currentTitle?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Candidates</h2>
          <p className="mt-1 text-sm text-[#1A1A1A]/60">Manage and track your talent pipeline.</p>
        </div>
        <button 
          onClick={() => setSearchParams({ create: 'true' })}
          className="flex items-center gap-2 rounded-full bg-[#1A1A1A] px-6 py-3 font-bold text-white transition-opacity hover:opacity-90"
        >
          <UserPlus size={18} />
          Add Candidate
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1A1A1A]/40" size={20} />
          <input 
            type="text" 
            placeholder="Search name, email, or role..."
            autoComplete="off"
            className="h-14 w-full rounded-2xl bg-white pl-12 pr-4 shadow-sm ring-1 ring-black/5 outline-none transition-all focus:ring-2 focus:ring-[#1A1A1A]/10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          {profile?.role === UserRole.HR_MANAGER && (
            <select 
              value={selectedRecruiter}
              onChange={(e) => setSelectedRecruiter(e.target.value)}
              className="h-14 rounded-2xl bg-white px-6 font-bold shadow-sm ring-1 ring-black/5 outline-none hover:bg-[#F5F5F0]"
            >
              <option value="all">All Recruiters</option>
              {recruiters.map(r => (
                <option key={r.id} value={r.uid}>{r.displayName}</option>
              ))}
            </select>
          )}
          <button className="flex h-14 items-center gap-2 rounded-2xl bg-white px-6 font-bold shadow-sm ring-1 ring-black/5 hover:bg-[#F5F5F0]">
            <Filter size={18} />
            Filters
          </button>
          <button 
            onClick={() => alert('CSV Upload: Select a CSV file to map and import candidates.')}
            className="flex h-14 items-center gap-2 rounded-2xl border border-[#E4E3E0] px-6 font-bold hover:bg-[#F5F5F0]"
          >
            Bulk Upload
          </button>
          <select className="h-14 rounded-2xl bg-white px-6 font-bold shadow-sm ring-1 ring-black/5 outline-none hover:bg-[#F5F5F0]">
            <option>Latest First</option>
            <option>Name A-Z</option>
            <option>Relevance</option>
          </select>
        </div>
      </div>

      {/* List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-[#1A1A1A]/40">Loading candidates...</div>
        ) : filteredCandidates.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-[32px] border-2 border-dashed border-[#E4E3E0] text-[#1A1A1A]/40">
            <Users size={48} className="mb-4 opacity-20" />
            <p className="font-bold uppercase tracking-widest text-sm">No candidates found</p>
          </div>
        ) : (
          filteredCandidates.map((candidate) => (
            <CandidateRow key={candidate.id} candidate={candidate} />
          ))
        )}
      </div>

      <CreateCandidateModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setSearchParams({})} 
      />
    </div>
  );
}

function CandidateRow({ candidate }: { candidate: any; key?: string }) {
  return (
    <Link 
      to={`/candidates/${candidate.id}`}
      className="group flex flex-col gap-6 rounded-[32px] bg-white p-6 shadow-sm ring-1 ring-black/5 transition-all hover:shadow-xl hover:ring-[#F27D26]/20 lg:flex-row lg:items-center"
    >
      {/* Avatar & Basic Info */}
      <div className="flex items-center gap-5 lg:w-1/4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#F5F5F0] text-xl font-bold text-[#1A1A1A]/40 transition-colors group-hover:bg-[#1A1A1A] group-hover:text-white">
          {candidate.firstName?.[0] || '?'}{candidate.lastName?.[0] || ''}
        </div>
        <div className="flex-1 truncate">
          <h4 className="truncate text-lg font-bold tracking-tight">{candidate.firstName || 'Unknown'} {candidate.lastName || ''}</h4>
          <p className="truncate text-xs text-[#1A1A1A]/40 uppercase font-bold tracking-widest mt-0.5">{candidate.currentTitle || 'No Title'}</p>
        </div>
      </div>

      {/* Stats/Status */}
      <div className="grid grid-cols-2 gap-4 lg:flex lg:flex-1 lg:items-center lg:justify-between lg:gap-8 lg:px-8 lg:border-x lg:border-[#E4E3E0]">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Experience</span>
          <span className="text-sm font-bold">{candidate.currentCompany || 'N/A'}</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Contact</span>
          <div className="flex items-center gap-3 text-[#1A1A1A]/60">
             <Mail size={14} />
             <Phone size={14} />
             {candidate.linkedinUrl && <Linkedin size={14} />}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Stage</span>
          <span className={cn(
            "inline-flex w-fit rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider",
            candidate.stage === 'Hired' ? "bg-emerald-100 text-emerald-600" :
            candidate.stage === 'Offer' ? "bg-[#1A1A1A] text-white" : "bg-[#F5F5F0] text-[#1A1A1A]/60"
          )}>
            {candidate.stage || 'New'}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between lg:w-48">
        <div className="flex flex-col lg:items-end">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Last Activity</span>
          <span className="text-sm font-medium">
            {candidate.updatedAt ? 
              formatDistanceToNow(candidate.updatedAt.toDate(), { addSuffix: true }) : 
              candidate.createdAt ? 
              formatDistanceToNow(candidate.createdAt.toDate(), { addSuffix: true }) : 
              'Just now'
            }
          </span>
        </div>
        <div className="rounded-full p-2 text-[#1A1A1A]/20 transition-all group-hover:translate-x-1 group-hover:text-[#1A1A1A]">
          <ChevronRight size={24} />
        </div>
      </div>
    </Link>
  );
}
