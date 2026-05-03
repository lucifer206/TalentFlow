import { motion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, ShieldCheck, Zap } from 'lucide-react';
import { useEffect } from 'react';

export default function Landing() {
  const { user, signIn, profile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleAction = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      signIn();
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#1A1A1A]">
      <header className="flex h-24 items-center justify-between px-8 lg:px-16">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1A1A1A] text-white">
            <BarChart3 size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight">TalentFlow</span>
        </div>
        <button 
          onClick={handleAction}
          className="rounded-full bg-[#1A1A1A] px-8 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
        >
          {user ? 'Go to Dashboard' : 'Sign In'}
        </button>
      </header>

      <main className="px-8 pt-20 lg:px-16">
        <div className="grid grid-cols-1 gap-20 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-sm font-bold uppercase tracking-widest text-[#F27D26]">Next-Gen ATS</span>
            <h1 className="mt-6 text-7xl font-light leading-[1.1] tracking-tight lg:text-8xl">
              Recruit <span className="font-serif italic text-[#F27D26]">Faster.</span><br />
              Collaborate <span className="font-serif italic text-blue-600">Smarter.</span>
            </h1>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-[#1A1A1A]/60">
              The only recruitment CRM designed for high-growth teams. Automate pipeline management and empower team leads with actionable insights.
            </p>
            <div className="mt-12 flex flex-wrap gap-6">
              <button 
                onClick={handleAction}
                className="group flex items-center gap-3 rounded-full bg-[#1A1A1A] px-10 py-5 text-lg font-bold text-white transition-all hover:gap-5"
              >
                Get Started
                <ArrowRight size={24} />
              </button>
              <button className="rounded-full border border-[#1A1A1A]/10 px-10 py-5 text-lg font-bold transition-colors hover:bg-[#1A1A1A]/5">
                View Demo
              </button>
            </div>
            
            <div className="mt-20 grid grid-cols-3 gap-8 border-t border-[#1A1A1A]/10 pt-12">
              <div>
                <p className="text-3xl font-bold">12k+</p>
                <p className="text-sm text-[#1A1A1A]/60 font-medium uppercase tracking-wider">Hires Made</p>
              </div>
              <div>
                <p className="text-3xl font-bold">200+</p>
                <p className="text-sm text-[#1A1A1A]/60 font-medium uppercase tracking-wider">Global Teams</p>
              </div>
              <div>
                <p className="text-3xl font-bold">98%</p>
                <p className="text-sm text-[#1A1A1A]/60 font-medium uppercase tracking-wider">Satisfaction</p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="hidden lg:block pl-20"
          >
            <div className="relative h-full w-full">
              <div className="absolute -left-12 -top-12 h-64 w-64 rounded-full bg-blue-100 blur-3xl opacity-50" />
              <div className="absolute -bottom-12 -right-12 h-64 w-64 rounded-full bg-orange-100 blur-3xl opacity-50" />
              
              <div className="relative overflow-hidden rounded-[40px] bg-white p-2 shadow-2xl ring-1 ring-white/20">
                <div className="rounded-[32px] bg-[#1A1A1A] p-2">
                   <div className="aspect-[4/5] overflow-hidden rounded-[24px] bg-[#F5F5F0]">
                      <img 
                        src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=800" 
                        alt="TalentFlow Dashboard"
                        className="h-full w-full object-cover grayscale brightness-110 contrast-125"
                      />
                   </div>
                </div>
              </div>

              {/* Floating Widgets */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -right-4 top-20 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-black/5"
              >
                <Zap className="mb-2 text-[#F27D26]" />
                <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/40">Pipeline Speed</p>
                <p className="text-2xl font-bold">+24%</p>
              </motion.div>

              <motion.div 
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute -left-10 bottom-20 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-black/5"
              >
                <ShieldCheck className="mb-2 text-blue-600" />
                <p className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/40">Compliance</p>
                <p className="text-2xl font-bold">100%</p>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </main>

      <section className="mt-40 border-t border-[#1A1A1A]/10 bg-white py-32 px-8 lg:px-16">
        <h2 className="text-center text-4xl font-light tracking-tight lg:text-5xl"> Trusted by industry pioneers</h2>
        <div className="mt-16 flex flex-wrap justify-center gap-16 opacity-30 grayscale">
          {/* Mock Logos */}
          {['Aperture', 'Lumina', 'Vertex', 'Novus', 'Prisma'].map(logo => (
            <span key={logo} className="text-2xl font-bold italic font-serif">{logo}</span>
          ))}
        </div>
      </section>
    </div>
  );
}
