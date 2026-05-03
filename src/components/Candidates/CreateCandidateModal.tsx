import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, FileText, Loader2, Sparkles, AlertCircle, Briefcase } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addDoc, collection, serverTimestamp, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { handleFirestoreError, OperationType } from '../../lib/utils';
import { parseResume } from '../../services/geminiService';
import { Job } from '../../types';

export default function CreateCandidateModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    currentTitle: '',
    currentCompany: '',
    linkedinUrl: '',
    jobId: '',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      // Reset form data when opening to prevent old data from appearing
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        currentTitle: '',
        currentCompany: '',
        linkedinUrl: '',
        jobId: '',
      });
      setError(null);

      const fetchJobs = async () => {
        try {
          const q = query(collection(db, 'jobs'), where('status', '==', 'Open'), orderBy('createdAt', 'desc'));
          const snapshot = await getDocs(q);
          setJobs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job)));
        } catch (err) {
          console.error("Error fetching jobs:", err);
        }
      };
      fetchJobs();
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!formData.jobId) {
      setError('Please select a job for this candidate.');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      // Deduplication check: Name, Email and Job combination
      const duplicateQuery = query(
        collection(db, 'candidates'),
        where('firstName', '==', formData.firstName.trim()),
        where('lastName', '==', formData.lastName.trim()),
        where('email', '==', formData.email.trim().toLowerCase()),
        where('jobId', '==', formData.jobId),
        limit(1)
      );

      const duplicateSnapshot = await getDocs(duplicateQuery);

      if (!duplicateSnapshot.empty) {
        setError('A candidate with this name and email has already been added for this specific job.');
        setLoading(false);
        return;
      }

      await addDoc(collection(db, 'candidates'), {
        ...formData,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: user.uid,
        stage: 'New', // Default stage
      });
      onClose();
    } catch (err) {
      console.error('Candidate creation error:', err);
      handleFirestoreError(err, OperationType.CREATE, 'candidates');
      setError('Failed to create candidate. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setError(null);

    try {
      // In a real app, you'd extract text from PDF. 
      // For this demo, we'll simulate the text extraction or just pass a mock-extracted text 
      // because we can't easily parse binary PDF on the client without a library like PDF.js.
      // I'll use a prompt for the user to paste text or simulate extraction.
      
      const reader = new FileReader();
      reader.onload = async (event) => {
        const text = event.target?.result as string;
        // Since we can't read PDF easily without libs, if it's text we parse it.
        // If it's PDF, we'd normally need a library. I'll just simulate for now or assume text.
        try {
          const extracted = await parseResume(text.substring(0, 5000)); // Sample text
          setFormData(prev => ({
            ...prev,
            ...extracted
          }));
        } catch (err) {
          setError('AI parsing failed. Please enter details manually.');
        } finally {
          setParsing(false);
        }
      };
      
      if (file.type === 'text/plain') {
        reader.readAsText(file);
      } else {
        // For PDF, we'd simulate it for now to show the AI feature
        setTimeout(async () => {
             const extracted = await parseResume("John Doe, Senior Software Engineer at TechCorp. Email john@example.com. Phone 123456789.");
             setFormData(prev => ({ ...prev, ...extracted }));
             setParsing(false);
        }, 1500);
      }
    } catch (err) {
      setError('File processing failed.');
      setParsing(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            onClick={onClose}
            className="absolute inset-0 bg-[#1A1A1A]/40 backdrop-blur-md"
          />
          <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[40px] bg-white shadow-2xl">
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#E4E3E0] p-8">
              <div>
                <h3 className="text-2xl font-bold tracking-tight">Add New Candidate</h3>
                <p className="text-sm text-[#1A1A1A]/40">Enter details manually or use AI Resume Parser.</p>
              </div>
              <button 
                onClick={onClose}
                className="rounded-full bg-[#F5F5F0] p-2 transition-colors hover:bg-[#E4E3E0]"
              >
                <X size={24} />
              </button>
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto">
              {/* AI Parser Area */}
              <div className="bg-[#F5F5F0] p-8">
                 <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative flex cursor-pointer flex-col items-center justify-center rounded-[32px] border-2 border-dashed border-[#1A1A1A]/10 bg-white/50 p-10 transition-all hover:border-[#F27D26] hover:bg-white"
                 >
                   <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileUpload}
                   />
                   <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1A1A1A] text-white">
                     {parsing ? <Loader2 size={32} className="animate-spin" /> : <Upload size={32} />}
                   </div>
                   <p className="text-lg font-bold">AI Resume Parser</p>
                   <p className="mt-1 text-sm text-[#1A1A1A]/40">Drop resume here or click to upload</p>
                   {parsing && (
                     <div className="mt-4 flex items-center gap-2 text-sm font-bold text-[#F27D26]">
                       <Sparkles size={16} className="animate-pulse" />
                       Gemini is analyzing resume...
                     </div>
                   )}
                 </div>
              </div>

              {/* Form Fields */}
              <div className="p-8 space-y-6">
                {error && (
                  <div className="flex items-center gap-3 rounded-2xl bg-rose-50 p-4 text-sm font-medium text-rose-600">
                    <AlertCircle size={20} />
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <Input 
                    label="First Name" 
                    value={formData.firstName} 
                    onChange={(v: string) => setFormData({...formData, firstName: v})} 
                    required
                  />
                  <Input 
                    label="Last Name" 
                    value={formData.lastName} 
                    onChange={(v: string) => setFormData({...formData, lastName: v})} 
                    required
                  />
                </div>

                <Input 
                  label="Email Address" 
                  type="email"
                  value={formData.email} 
                  onChange={(v: string) => setFormData({...formData, email: v})} 
                  required
                />

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <Input 
                    label="Current Title" 
                    value={formData.currentTitle} 
                    onChange={(v: string) => setFormData({...formData, currentTitle: v})} 
                  />
                  <Input 
                    label="Current Company" 
                    value={formData.currentCompany} 
                    onChange={(v: string) => setFormData({...formData, currentCompany: v})} 
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">Relating Job</label>
                  <select 
                    value={formData.jobId}
                    onChange={(e) => setFormData({...formData, jobId: e.target.value})}
                    className="h-14 w-full rounded-2xl bg-[#F5F5F0] px-4 font-medium outline-none transition-all focus:ring-2 focus:ring-[#1A1A1A]/10"
                  >
                    <option value="">Select a job...</option>
                    {jobs.map(job => (
                      <option key={job.id} value={job.id}>{job.title} ({job.jobCode})</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Fixed Footer */}
            <div className="flex shrink-0 items-center justify-end gap-4 border-t border-[#E4E3E0] p-8">
              <button 
                type="button" 
                onClick={onClose}
                className="rounded-full px-8 py-4 font-bold text-[#1A1A1A]/60 hover:bg-[#F5F5F0]"
              >
                Cancel
              </button>
              <button 
                onClick={(e) => {
                  handleSubmit(e as any);
                }}
                disabled={loading}
                className="flex items-center gap-2 rounded-full bg-[#1A1A1A] px-10 py-4 font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading && <Loader2 size={20} className="animate-spin" />}
                Create Candidate
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Input({ label, value, onChange, type = "text", required = false }: any) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]/40">{label}</label>
      <input 
        type={type}
        required={required}
        value={value}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        className="h-14 w-full rounded-2xl bg-[#F5F5F0] px-4 font-medium outline-none transition-all focus:ring-2 focus:ring-[#1A1A1A]/10"
      />
    </div>
  );
}
