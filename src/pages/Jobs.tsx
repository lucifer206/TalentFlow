import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  serverTimestamp,
  orderBy,
  onSnapshot 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../hooks/useAuth';
import { Job, UserRole, Candidate } from '../types';
import { 
  Plus, 
  Search, 
  ChevronRight, 
  Briefcase, 
  Users, 
  Tag, 
  Clock,
  X,
  Loader2,
  FileText,
  CheckCircle2
} from 'lucide-react';

export default function JobsPage() {
  const { profile, user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [relatedCandidates, setRelatedCandidates] = useState<Candidate[]>([]);
  
  const TEAMS = [
    'Engineering',
    'Design',
    'Product',
    'Marketing',
    'Sales',
    'Human Resources',
    'Finance',
    'Legal',
    'Operations',
    'Customer Success',
    'Executive'
  ];

  // Form State
  const [newJob, setNewJob] = useState({
    title: '',
    jobCode: '',
    description: '',
    skills: '',
    essentialQualifications: '',
    preferredQualifications: '',
    keywords: '',
    department: 'Engineering',
    team: 'Engineering'
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const jobData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job));
      setJobs(jobData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (selectedJob) {
      const q = query(collection(db, 'candidates'), where('jobId', '==', selectedJob.id));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setRelatedCandidates(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Candidate)));
      });
      return () => unsubscribe();
    }
  }, [selectedJob]);

  const handleCreateJob = async () => {
    if (!newJob.title || !newJob.jobCode) return;
    setSaving(true);
    try {
      const jobData = {
        title: newJob.title,
        jobCode: newJob.jobCode,
        description: newJob.description,
        skills: newJob.skills.split(',').map(s => s.trim()).filter(Boolean),
        essentialQualifications: newJob.essentialQualifications,
        preferredQualifications: newJob.preferredQualifications,
        keywords: newJob.keywords.split(',').map(k => k.trim()).filter(Boolean),
        department: newJob.department,
        team: newJob.team,
        status: 'Open' as const,
        updatedAt: serverTimestamp()
      };

      if (isEditing && selectedJob) {
        const { doc, updateDoc } = await import('firebase/firestore');
        await updateDoc(doc(db, 'jobs', selectedJob.id), jobData);
        setIsEditing(false);
        setSelectedJob({ ...selectedJob, ...jobData } as Job);
      } else {
        await addDoc(collection(db, 'jobs'), {
          ...jobData,
          createdById: user?.uid,
          createdAt: serverTimestamp()
        });
        setIsCreating(false);
      }

      setNewJob({
        title: '',
        jobCode: '',
        description: '',
        skills: '',
        essentialQualifications: '',
        preferredQualifications: '',
        keywords: '',
        department: 'Engineering',
        team: 'Engineering'
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (job: Job) => {
    setNewJob({
      title: job.title,
      jobCode: job.jobCode,
      description: job.description,
      skills: Array.isArray(job.skills) ? job.skills.join(', ') : '',
      essentialQualifications: job.essentialQualifications || '',
      preferredQualifications: job.preferredQualifications || '',
      keywords: Array.isArray(job.keywords) ? job.keywords.join(', ') : '',
      department: job.department || 'Engineering',
      team: job.team || 'Engineering'
    });
    setIsEditing(true);
    setIsCreating(true);
  };

  const isHRManager = profile?.role === UserRole.HR_MANAGER;

  if (loading) return <div className="flex h-64 items-center justify-center italic text-[#1A1A1A]/40">Loading workspace...</div>;

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-[#1A1A1A]">Job Openings</h1>
          <p className="mt-2 text-[#1A1A1A]/60 font-serif italic text-lg">{jobs.length} active roles across teams</p>
        </div>
        {isHRManager && !selectedJob && !isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 rounded-full bg-[#1A1A1A] px-10 py-4 font-bold text-white transition-all hover:scale-105 hover:bg-[#F27D26]"
          >
            <Plus size={20} />
            Create Job Record
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isCreating ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="rounded-[40px] bg-white p-10 shadow-sm ring-1 ring-black/5"
          >
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-2xl font-bold">{isEditing ? 'Edit Job Specification' : 'New Job Specification'}</h2>
              <button onClick={() => {
                setIsCreating(false);
                setIsEditing(false);
              }} className="rounded-full p-2 hover:bg-[#F5F5F0]">
                <X size={24} />
              </button>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
              <div className="space-y-6">
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Job Title</label>
                  <input 
                    className="mt-2 w-full rounded-2xl border border-[#E4E3E0] p-4 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10"
                    placeholder="e.g. Senior Frontend Engineer"
                    value={newJob.title}
                    onChange={e => setNewJob({...newJob, title: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Job Code</label>
                  <input 
                    className="mt-2 w-full rounded-2xl border border-[#E4E3E0] p-4 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10"
                    placeholder="e.g. ENG-2024-001"
                    value={newJob.jobCode}
                    onChange={e => setNewJob({...newJob, jobCode: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Recruiting Team</label>
                  <select 
                    className="mt-2 w-full rounded-2xl border border-[#E4E3E0] p-4 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10 appearance-none bg-white"
                    value={newJob.team}
                    onChange={e => setNewJob({...newJob, team: e.target.value, department: e.target.value})}
                  >
                    {TEAMS.map(team => (
                      <option key={team} value={team}>{team}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Skills (comma separated)</label>
                  <input 
                    className="mt-2 w-full rounded-2xl border border-[#E4E3E0] p-4 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10"
                    placeholder="React, TypeScript, Next.js"
                    value={newJob.skills}
                    onChange={e => setNewJob({...newJob, skills: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Keywords (comma separated)</label>
                  <input 
                    className="mt-2 w-full rounded-2xl border border-[#E4E3E0] p-4 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10"
                    placeholder="React, TypeScript, Next.js"
                    value={newJob.keywords}
                    onChange={e => setNewJob({...newJob, keywords: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Job Description</label>
                  <textarea 
                    className="mt-2 h-32 w-full rounded-2xl border border-[#E4E3E0] p-4 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10"
                    placeholder="Brief overview of the role..."
                    value={newJob.description}
                    onChange={e => setNewJob({...newJob, description: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Essential Qualifications</label>
                  <textarea 
                    className="mt-2 h-24 w-full rounded-2xl border border-[#E4E3E0] p-4 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10"
                    placeholder="Required education or experience..."
                    value={newJob.essentialQualifications}
                    onChange={e => setNewJob({...newJob, essentialQualifications: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Preferred Qualifications</label>
                  <textarea 
                    className="mt-2 h-24 w-full rounded-2xl border border-[#E4E3E0] p-4 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10"
                    placeholder="Bonus qualifications..."
                    value={newJob.preferredQualifications}
                    onChange={e => setNewJob({...newJob, preferredQualifications: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div className="mt-12 flex justify-end gap-4 border-t border-black/5 pt-10">
              <button 
                onClick={() => {
                  setIsCreating(false);
                  setIsEditing(false);
                }}
                className="px-8 py-4 font-bold text-[#1A1A1A]/40 hover:text-[#1A1A1A]"
              >
                Discard Changes
              </button>
              <button 
                type="button"
                onClick={handleCreateJob}
                disabled={saving || !newJob.title || !newJob.jobCode}
                className="flex items-center gap-2 rounded-full bg-[#F27D26] px-12 py-4 font-bold text-white shadow-xl shadow-orange-500/20 transition-all hover:scale-105 disabled:opacity-50"
              >
                {saving && <Loader2 className="animate-spin" size={18} />}
                {isEditing ? 'Update Job Profile' : 'Save Job Profile'}
              </button>
            </div>
          </motion.div>
        ) : selectedJob ? (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="flex items-center gap-4">
              <button onClick={() => setSelectedJob(null)} className="rounded-full bg-white p-3 shadow-md ring-1 ring-black/5 hover:bg-[#F5F5F0]">
                <ChevronRight className="rotate-180" size={20} />
              </button>
              <div className="flex-1">
                <h2 className="text-3xl font-bold tracking-tight">{selectedJob.title}</h2>
                <div className="mt-1 flex items-center gap-3 text-sm text-[#1A1A1A]/40">
                  <span className="font-bold text-[#F27D26]">{selectedJob.jobCode}</span>
                  <span>•</span>
                  <span>{selectedJob.team || selectedJob.department}</span>
                </div>
              </div>
              {isHRManager && (
                <button 
                  onClick={() => handleEditClick(selectedJob)}
                  className="rounded-full bg-[#1A1A1A] px-6 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90"
                >
                  Edit Profile
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-10">
                <div className="rounded-[40px] bg-white p-10 shadow-sm ring-1 ring-black/5">
                  <h3 className="text-xl font-bold mb-6">Job Specification</h3>
                  <div className="prose prose-stone">
                    <p className="leading-relaxed text-[#1A1A1A]/70 whitespace-pre-wrap">{selectedJob.description}</p>
                  </div>

                  <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
                    <div>
                      <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">
                        <CheckCircle2 size={14} />
                        Essential Qualifications
                      </h4>
                      <p className="mt-4 text-sm leading-relaxed text-[#1A1A1A]/70">{selectedJob.essentialQualifications || 'N/A'}</p>
                    </div>
                    <div>
                      <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">
                        <Tag size={14} />
                        Keywords
                      </h4>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {selectedJob.keywords?.map(k => (
                          <span key={k} className="rounded-lg bg-[#F5F5F0] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider">{k}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-[40px] bg-[#1A1A1A] p-10 text-white shadow-xl">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-xl font-bold tracking-tight">Related Candidates</h3>
                    <span className="rounded-full bg-white/10 px-4 py-1 text-xs font-bold">{relatedCandidates.length} Active</span>
                  </div>
                  
                  {relatedCandidates.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 rounded-3xl border border-white/10 text-white/30">
                      <Users size={32} className="mb-4 opacity-20" />
                      <p className="font-serif italic">No candidates linked to this profile yet.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {relatedCandidates.map(c => (
                        <div key={c.id} className="flex flex-col gap-2 rounded-3xl bg-white/5 p-6 ring-1 ring-white/10 hover:bg-white/10 transition-all">
                          <p className="font-bold">{c.firstName} {c.lastName}</p>
                          <div className="flex items-center justify-between">
                             <span className="text-xs text-white/40">{c.currentTitle}</span>
                             <span className="rounded-full bg-[#F27D26] px-3 py-1 text-[10px] font-bold">{c.stage || 'New'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-8">
                <div className="rounded-[40px] bg-white p-8 shadow-sm ring-1 ring-black/5">
                  <h3 className="text-lg font-bold mb-6">Market Intelligence</h3>
                  <div className="space-y-6">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-black/40">Competitor Hunt</span>
                      <p className="text-sm">FAANG, Fintech start-ups</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-black/40">Difficulty Level</span>
                      <div className="flex gap-1">
                         {[1,2,3,4,5].map(i => (
                           <div key={i} className={`h-1 flex-1 rounded-full ${i <= 4 ? 'bg-[#F27D26]' : 'bg-black/5'}`} />
                         ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {jobs.map((job) => (
              <motion.button
                key={job.id}
                whileHover={{ y: -5 }}
                onClick={() => setSelectedJob(job)}
                className="group flex flex-col rounded-[40px] bg-white p-8 text-left shadow-sm ring-1 ring-black/5 transition-all hover:shadow-xl hover:shadow-black/5"
              >
                <div className="mb-6 flex items-center justify-between">
                  <div className="h-12 w-12 rounded-2xl bg-[#F5F5F0] flex items-center justify-center text-[#F27D26]">
                    <Briefcase size={24} />
                  </div>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                    {job.status}
                  </span>
                </div>
                <h3 className="mb-2 text-xl font-bold text-[#1A1A1A]">{job.title}</h3>
                <p className="text-xs font-bold text-[#F27D26] uppercase tracking-wider mb-4">{job.jobCode}</p>
                <p className="line-clamp-3 text-sm leading-relaxed text-[#1A1A1A]/60">
                  {job.description}
                </p>
                <div className="mt-10 flex items-center justify-between border-t border-black/5 pt-6 group-hover:border-black/10">
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold uppercase tracking-tighter text-black/40">Team</span>
                      <span className="text-xs font-medium">{job.team || job.department}</span>
                    </div>
                  </div>
                  <ChevronRight className="text-[#1A1A1A]/20 transition-all group-hover:translate-x-1 group-hover:text-[#1A1A1A]" />
                </div>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
