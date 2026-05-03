import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  doc, 
  onSnapshot, 
  updateDoc, 
  deleteDoc,
  collection, 
  query, 
  where, 
  getDoc,
  orderBy, 
  addDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { 
  Mail, 
  Phone, 
  Linkedin, 
  Download, 
  Calendar, 
  Clock, 
  MessageSquare, 
  Sparkles, 
  ChevronRight,
  User,
  MapPin,
  Briefcase,
  Plus,
  AlertCircle,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { cn, handleFirestoreError, OperationType } from '../../lib/utils';
import { useAuth } from '../../hooks/useAuth';
import { motion } from 'motion/react';
import { enrichCandidate } from '../../services/geminiService';
import { ApplicationStage, Job, UserRole } from '../../types';

export default function CandidateProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [candidate, setCandidate] = useState<any>(null);
  const [recruiterName, setRecruiterName] = useState('Loading...');
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [enriching, setEnriching] = useState(false);
  const [activeTab, setActiveTab] = useState('Overview');
  const [isEditingBasic, setIsEditingBasic] = useState(false);
  const [editedCandidate, setEditedCandidate] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const canEdit = useMemo(() => {
    if (!profile || !candidate) return false;
    if (profile.role === UserRole.HR_MANAGER) return true;
    return candidate.createdBy === user?.uid;
  }, [profile, candidate, user]);

  const canDelete = useMemo(() => {
    if (!profile || !candidate) return false;
    // HR Managers and heads can delete any candidate
    if ([UserRole.HR_MANAGER, UserRole.HR_HEAD].includes(profile.role as any)) return true;
    // Recruiters can only delete candidates they created
    return profile.role === UserRole.RECRUITER && candidate.createdBy === user?.uid;
  }, [profile, candidate, user]);

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(db, 'candidates', id));
      setIsDeleteModalOpen(false);
      navigate('/candidates');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `candidates/${id}`);
    } finally {
      setDeleting(false);
    }
  };

  const hasUnsavedChanges = useMemo(() => {
    if (!candidate || !editedCandidate) return false;
    const fields = ['firstName', 'lastName', 'email', 'phone', 'currentTitle', 'currentCompany', 'summary', 'skills', 'stage', 'enrichmentData'];
    return fields.some(f => JSON.stringify(candidate[f]) !== JSON.stringify(editedCandidate[f]));
  }, [candidate, editedCandidate]);

  useEffect(() => {
    if (!id) return;

    const unsubscribe = onSnapshot(doc(db, 'candidates', id), async (snapshot) => {
      if (snapshot.exists()) {
        const data = { id: snapshot.id, ...snapshot.data() } as any;
        setCandidate(data);
        if (!editedCandidate) {
          setEditedCandidate(data);
        }

        // Fetch Recruiter Name
        if (data.createdBy) {
          const uDoc = await getDoc(doc(db, 'users', data.createdBy));
          if (uDoc.exists()) {
            setRecruiterName(uDoc.data().displayName);
          } else {
            setRecruiterName('Unknown Recruiter');
          }
        }

        // Fetch Job
        if (data.jobId) {
          const jDoc = await getDoc(doc(db, 'jobs', data.jobId));
          if (jDoc.exists()) {
            setJob({ id: jDoc.id, ...jDoc.data() } as Job);
          }
        }
      } else {
        navigate('/candidates');
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `candidates/${id}`);
    });

    return () => unsubscribe();
  }, [id, navigate]);

  const handleSave = async () => {
    if (!editedCandidate || !id) return;
    setSaving(true);
    try {
      const updateData = {
        firstName: editedCandidate.firstName || '',
        lastName: editedCandidate.lastName || '',
        email: editedCandidate.email || '',
        phone: editedCandidate.phone || '',
        currentTitle: editedCandidate.currentTitle || '',
        currentCompany: editedCandidate.currentCompany || '',
        linkedinUrl: editedCandidate.linkedinUrl || '',
        summary: editedCandidate.summary || '',
        skills: editedCandidate.skills || [],
        stage: editedCandidate.stage || 'New',
        enrichmentData: editedCandidate.enrichmentData || null,
        updatedAt: serverTimestamp()
      };

      await updateDoc(doc(db, 'candidates', id), updateData);
      
      // Log event if stage changed
      if (candidate?.stage !== editedCandidate.stage) {
        await addDoc(collection(db, 'events'), {
          candidateId: id,
          type: 'StageTransition',
          description: `Stage changed to ${editedCandidate.stage}`,
          createdBy: user?.uid,
          createdAt: serverTimestamp(),
          date: new Date().toISOString()
        });
      }

      const updatedCandidate = { ...candidate, ...updateData, id };
      setCandidate(updatedCandidate);
      setEditedCandidate(updatedCandidate);
      setIsEditingBasic(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `candidates/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleEnrich = async () => {
    if (!candidate || !id) return;
    setEnriching(true);
    try {
      const data = await enrichCandidate(candidate);
      const updateData = {
        enrichmentData: data,
        updatedAt: serverTimestamp()
      };
      await updateDoc(doc(db, 'candidates', id), updateData);
      setEditedCandidate({ ...editedCandidate, enrichmentData: data });
    } catch (err) {
      console.error(err);
    } finally {
      setEnriching(false);
    }
  };

  const handleStageChange = (newStage: ApplicationStage) => {
    if (!editedCandidate) return;
    setEditedCandidate({ ...editedCandidate, stage: newStage });
  };

  if (loading) return <div className="flex h-64 items-center justify-center">Loading profile...</div>;

  return (
    <div className="space-y-10">
      {/* Header / Profile Info */}
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-center gap-8">
          <div className="flex h-32 w-32 items-center justify-center rounded-[40px] bg-[#1A1A1A] text-4xl font-bold text-white shadow-2xl">
            {editedCandidate?.firstName?.[0]}{editedCandidate?.lastName?.[0]}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-4">
              {isEditingBasic ? (
                <div className="flex gap-2">
                  <input 
                    className="text-4xl font-bold tracking-tight bg-transparent border-b border-[#1A1A1A] outline-none"
                    value={editedCandidate?.firstName || ''}
                    onChange={(e) => setEditedCandidate({...editedCandidate, firstName: e.target.value})}
                  />
                  <input 
                    className="text-4xl font-bold tracking-tight bg-transparent border-b border-[#1A1A1A] outline-none"
                    value={editedCandidate?.lastName || ''}
                    onChange={(e) => setEditedCandidate({...editedCandidate, lastName: e.target.value})}
                  />
                </div>
              ) : (
                <h2 className="text-4xl font-bold tracking-tight">{editedCandidate?.firstName} {editedCandidate?.lastName}</h2>
              )}
              {hasUnsavedChanges ? (
                <span className="rounded-full bg-amber-100 px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-600">
                  Unsaved Changes
                </span>
              ) : (
                <span className="rounded-full bg-emerald-100 px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                  Profile Saved
                </span>
              )}
            </div>
            {isEditingBasic ? (
              <div className="mt-2 flex gap-4">
                <div className="flex items-center gap-2 border-b border-black/10">
                  <Briefcase size={16} className="text-black/40" />
                  <input 
                    className="text-xl text-[#1A1A1A]/60 bg-transparent outline-none"
                    value={editedCandidate?.currentTitle || ''}
                    placeholder="Job Title"
                    onChange={(e) => setEditedCandidate({...editedCandidate, currentTitle: e.target.value})}
                  />
                </div>
                <div className="flex items-center gap-2 border-b border-black/10">
                  <MapPin size={16} className="text-black/40" />
                  <input 
                    className="text-xl font-bold text-[#1A1A1A] bg-transparent outline-none"
                    value={editedCandidate?.currentCompany || ''}
                    placeholder="Company"
                    onChange={(e) => setEditedCandidate({...editedCandidate, currentCompany: e.target.value})}
                  />
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xl text-[#1A1A1A]/60">{editedCandidate?.currentTitle} at <span className="font-bold text-[#1A1A1A]">{editedCandidate?.currentCompany}</span></p>
            )}
            <div className="mt-6 flex flex-wrap gap-4">
              {isEditingBasic ? (
                <>
                  <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F0] px-4 py-2 ring-1 ring-black/5">
                    <Mail size={14} className="text-black/40" />
                    <input 
                      className="bg-transparent text-xs font-medium outline-none"
                      value={editedCandidate?.email || ''}
                      onChange={(e) => setEditedCandidate({...editedCandidate, email: e.target.value})}
                      placeholder="Email"
                    />
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F0] px-4 py-2 ring-1 ring-black/5">
                    <Phone size={14} className="text-black/40" />
                    <input 
                      className="bg-transparent text-xs font-medium outline-none"
                      value={editedCandidate?.phone || ''}
                      onChange={(e) => setEditedCandidate({...editedCandidate, phone: e.target.value})}
                      placeholder="Phone"
                    />
                  </div>
                </>
              ) : (
                <>
                  <ContactBadge icon={<Mail size={14} />} label={editedCandidate?.email} />
                  <ContactBadge icon={<Phone size={14} />} label={editedCandidate?.phone || 'No phone'} />
                  {editedCandidate?.linkedinUrl && <ContactBadge icon={<Linkedin size={14} />} label="LinkedIn" />}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 rounded-full border border-[#E4E3E0] bg-white px-6 py-3 font-bold hover:bg-[#F5F5F0]">
            <Download size={18} />
            Resume
          </button>
          
          {canEdit ? (
            <>
              {canDelete && (
                <button 
                  onClick={() => setIsDeleteModalOpen(true)}
                  disabled={deleting}
                  className="rounded-full border border-red-200 px-6 py-3 font-bold text-red-500 transition-all hover:bg-red-50 disabled:opacity-50"
                >
                  {deleting ? <Loader2 size={18} className="animate-spin" /> : 'Remove Profile'}
                </button>
              )}
              {hasUnsavedChanges ? (
                <button 
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-full bg-[#F27D26] px-10 py-3 font-bold text-white shadow-xl transition-all hover:scale-105 hover:opacity-90 disabled:opacity-50"
                >
                  {saving && <Loader2 size={18} className="animate-spin" />}
                  Save Updates
                </button>
              ) : isEditingBasic ? (
                <button 
                  onClick={() => {
                    setIsEditingBasic(false);
                    setEditedCandidate({ ...candidate });
                  }}
                  className="rounded-full px-6 py-3 font-bold text-[#1A1A1A]/60 hover:bg-[#F5F5F0]"
                >
                  Cancel
                </button>
              ) : (
                <button 
                  onClick={() => setIsEditingBasic(true)}
                  className="flex items-center gap-2 rounded-full bg-[#1A1A1A] px-10 py-3 font-bold text-white transition-opacity hover:opacity-90"
                >
                  Edit Info
                </button>
              )}
            </>
          ) : (
            <div className="rounded-full bg-[#F5F5F0] px-6 py-3 text-xs font-bold text-[#1A1A1A]/40 uppercase tracking-widest ring-1 ring-black/5">
              Read Only
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-10 border-b border-[#E4E3E0]">
        {['Overview', 'Timeline', 'AI Enrichment', 'Documents'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "pb-4 text-sm font-bold uppercase tracking-widest transition-all",
              activeTab === tab 
                ? "border-b-2 border-[#1A1A1A] text-[#1A1A1A]" 
                : "text-[#1A1A1A]/40 hover:text-[#1A1A1A]/60"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-10">
          {activeTab === 'Overview' && (
            <>
              <div className="rounded-[40px] bg-white p-10 shadow-sm ring-1 ring-black/5">
                <h3 className="text-xl font-bold tracking-tight">Summary</h3>
                <textarea 
                  className="mt-6 w-full h-32 rounded-2xl border border-[#E4E3E0] p-4 text-[#1A1A1A]/70 outline-none focus:ring-2 focus:ring-[#1A1A1A]/10 bg-transparent"
                  value={editedCandidate?.summary || ''}
                  onChange={(e) => setEditedCandidate({...editedCandidate, summary: e.target.value})}
                  placeholder="Candidate profile summary..."
                />
                
                <h3 className="mt-10 text-xl font-bold tracking-tight">Skills</h3>
                <input 
                  className="mt-6 w-full rounded-2xl border border-[#E4E3E0] p-4 text-sm font-medium outline-none focus:ring-2 focus:ring-[#1A1A1A]/10"
                  placeholder="E.g. React, TypeScript, Design (comma separated)"
                  value={editedCandidate?.skills?.join(', ') || ''}
                  onChange={(e) => setEditedCandidate({...editedCandidate, skills: e.target.value.split(',').map(s => s.trim())})}
                />
              </div>

              {/* Application Status */}
              <div className="rounded-[40px] bg-white p-10 shadow-sm ring-1 ring-black/5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold tracking-tight">Stage Transition</h3>
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">Current Status</p>
                    <p className="mt-1 font-serif text-lg italic">{editedCandidate?.stage || 'New'}</p>
                  </div>
                </div>
                <div className="mt-10 flex items-center justify-between gap-2 overflow-x-auto pb-4">
                  {[
                    ApplicationStage.NEW,
                    ApplicationStage.SCREEN,
                    ApplicationStage.INTERVIEW,
                    ApplicationStage.OFFER,
                    ApplicationStage.HIRED
                  ].map((stage, idx, arr) => (
                    <div key={stage} className="flex items-center gap-2">
                       <button 
                        onClick={() => handleStageChange(stage)}
                        className={cn(
                          "flex h-12 flex-1 items-center gap-3 rounded-2xl px-6 font-bold transition-all",
                          editedCandidate?.stage === stage 
                            ? "bg-[#1A1A1A] text-white" 
                            : "bg-[#F5F5F0] text-[#1A1A1A]/40 hover:bg-[#E4E3E0]"
                        )}
                       >
                         <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-[10px]">
                            {idx + 1}
                         </span>
                         {stage}
                       </button>
                       {idx < arr.length - 1 && <ChevronRight size={16} className="text-[#E4E3E0]" />}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'AI Enrichment' && (
            <div className="rounded-[40px] bg-[#1A1A1A] p-10 text-white shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Sparkles size={24} className="text-[#F27D26]" />
                  <h3 className="text-2xl font-bold tracking-tight">TalentFlow Intelligence</h3>
                </div>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setEditedCandidate({
                      ...editedCandidate,
                      enrichmentData: { 
                        ...editedCandidate.enrichmentData, 
                        interviewQuestions: [...(editedCandidate.enrichmentData?.interviewQuestions || []), ""] 
                      }
                    })}
                    className="rounded-full bg-white/10 px-6 py-2 text-sm font-bold text-white hover:bg-white/20"
                  >
                    Add Question
                  </button>
                  <button 
                    onClick={handleEnrich}
                    disabled={enriching}
                    className="rounded-full bg-white px-6 py-2 text-sm font-bold text-[#1A1A1A] transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {enriching ? 'Enriching...' : 'Refresh Insights'}
                  </button>
                </div>
              </div>

              {editedCandidate?.enrichmentData && (
                <div className="mt-10 space-y-10">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white/40">Suggested Interview Questions</p>
                    <div className="mt-6 space-y-4">
                      {(editedCandidate.enrichmentData?.interviewQuestions || []).map((q: string, i: number) => (
                        <div key={i} className="flex gap-4 rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                          <div className="text-sm font-bold text-[#F27D26]">Q{i+1}</div>
                          <input 
                            className="w-full bg-transparent text-sm leading-relaxed outline-none border-b border-white/10"
                            value={q}
                            onChange={(e) => {
                              const newQs = [...editedCandidate.enrichmentData.interviewQuestions];
                              newQs[i] = e.target.value;
                              setEditedCandidate({
                                ...editedCandidate,
                                enrichmentData: { ...editedCandidate.enrichmentData, interviewQuestions: newQs }
                              });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-white/40">Experience Sentiment</p>
                      <textarea 
                        className="mt-4 w-full bg-transparent text-sm leading-relaxed text-white/80 outline-none border border-white/10 rounded-xl p-4"
                        value={editedCandidate.enrichmentData?.experienceSentiment || ''}
                        onChange={(e) => setEditedCandidate({
                          ...editedCandidate,
                          enrichmentData: { ...editedCandidate.enrichmentData, experienceSentiment: e.target.value }
                        })}
                      />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-white/40">Suggested Role</p>
                      <input 
                        className="mt-4 w-full bg-transparent text-lg font-bold outline-none border-b border-white/10"
                        value={editedCandidate.enrichmentData?.suggestedRole || ''}
                        onChange={(e) => setEditedCandidate({
                          ...editedCandidate,
                          enrichmentData: { ...editedCandidate.enrichmentData, suggestedRole: e.target.value }
                        })}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-6">
          <Section label="Quick Actions">
            <div className="grid grid-cols-1 gap-3">
              <ActionButton icon={<MessageSquare size={18} />} label="Messenger" />
              <ActionButton icon={<Phone size={18} />} label="Track Call" />
              <ActionButton icon={<Calendar size={18} />} label="Schedule Task" />
              <ActionButton icon={<Clock size={18} />} label="Snooze Candidate" />
            </div>
          </Section>

          <Section label="Application Info">
            <div className="space-y-4">
               <InfoItem label="Job Ref" value={job ? `${job.title} / #${job.jobCode}` : 'General Entry'} />
               <InfoItem label="Recruiter" value={candidate?.createdBy === user?.uid ? "Me (Owner)" : recruiterName} />
               <InfoItem label="Applied on" value={candidate?.createdAt ? new Date(candidate.createdAt.toDate()).toLocaleDateString() : 'N/A'} />
               <InfoItem label="Score" value="8.4 / 10" />
            </div>
          </Section>

          <div className="rounded-[32px] bg-[#1A1A1A] p-8 text-white">
             <h4 className="font-bold">Next Follow-up</h4>
             <p className="mt-2 text-sm text-white/40 leading-relaxed">Schedule a check-in with the team regarding this profile.</p>
             <button className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#F27D26] py-4 text-sm font-bold">
               Set Reminder
             </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full max-w-md rounded-[40px] bg-white p-10 shadow-2xl"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-red-50 text-red-500 mb-6 font-bold text-2xl">
              !
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Remove Profile?</h3>
            <p className="mt-4 text-[#1A1A1A]/60 leading-relaxed">
              This action will permanently delete <span className="font-bold text-[#1A1A1A]">{candidate?.firstName} {candidate?.lastName}'s</span> profile from TalentFlow. This cannot be undone.
            </p>
            <div className="mt-10 flex flex-col gap-3">
              <button 
                onClick={handleDelete}
                disabled={deleting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-red-500 py-4 font-bold text-white transition-all hover:bg-red-600 disabled:opacity-50"
              >
                {deleting && <Loader2 className="animate-spin" size={18} />}
                Confirm Deletion
              </button>
              <button 
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleting}
                className="w-full py-4 font-bold text-[#1A1A1A]/40 hover:text-[#1A1A1A]"
              >
                Go Back
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function ContactBadge({ icon, label }: { icon: React.ReactNode, label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-[#E4E3E0] px-3 py-1.5 text-xs font-medium text-[#1A1A1A]/60 transition-colors hover:border-[#1A1A1A] hover:text-[#1A1A1A] cursor-pointer">
      {icon}
      {label}
    </div>
  );
}

function Section({ label, children }: { label: string, children: React.ReactNode }) {
  return (
    <div className="rounded-[40px] bg-white p-8 shadow-sm ring-1 ring-black/5">
      <p className="mb-6 text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">{label}</p>
      {children}
    </div>
  );
}

function ActionButton({ icon, label }: { icon: React.ReactNode, label: string }) {
  return (
    <button className="flex items-center gap-4 rounded-2xl bg-[#F5F5F0] p-4 text-sm font-bold transition-all hover:bg-[#1A1A1A] hover:text-white">
      <div className="rounded-xl bg-white/50 p-2 group-hover:bg-white/10">
        {icon}
      </div>
      {label}
    </button>
  );
}

function InfoItem({ label, value }: { label: string, value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]/40">{label}</p>
      <p className="mt-1 font-bold text-sm">{value}</p>
    </div>
  );
}
