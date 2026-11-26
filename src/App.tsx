import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  BookOpen, 
  Briefcase, 
  Mic2, 
  Code2, 
  FileText, 
  User,
  LogOut,
  Search,
  Menu,
  X,
  Calendar,
  Users
} from 'lucide-react';
import { cn } from './lib/utils';

import LandingScreen from './screens/LandingScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import DashboardScreen from './screens/DashboardScreen';
import CourseHubScreen from './screens/CourseHubScreen';
import PlacementScreen from './screens/PlacementScreen';
import InterviewScreen from './screens/InterviewScreen';
import CodingScreen from './screens/CodingScreen';
import ResumeScreen from './screens/ResumeScreen';
import ProfileScreen from './screens/ProfileScreen';
import StudyPlannerScreen from './screens/StudyPlannerScreen';
import AuthScreen from './screens/AuthScreen';

type Screen = 'landing' | 'auth' | 'onboarding' | 'dashboard' | 'courses' | 'placements' | 'interviews' | 'coding' | 'resume' | 'profile' | 'study-plan';

import { CareerProvider, useCareer } from './lib/CareerContext';

function AppContent() {
  const { user, updateUser, updateRoadmap, streak, authChecked, logout, refreshProfile, searchQuery, setSearchQuery } = useCareer();
  const [currentScreen, setCurrentScreen] = useState<Screen>('landing');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const isStaff = user?.role === 'staff';

  useEffect(() => {
    if (!authChecked) return;
    if (user) {
      if (user.role === 'staff') {
        setCurrentScreen('dashboard');
      } else {
        setCurrentScreen(user.course_of_study ? 'dashboard' : 'onboarding');
      }
    }
  }, [authChecked]);

  const handleAuthSuccess = async (loggedInUser: any) => {
    updateUser(loggedInUser);
    await refreshProfile().catch(() => {});
    if (loggedInUser.role === 'staff') {
      setCurrentScreen('dashboard');
    } else {
      setCurrentScreen(loggedInUser.course_of_study ? 'dashboard' : 'onboarding');
    }
  };

  const handleOnboardingComplete = (userData: any, roadmapData: any) => {
    updateUser((prev: any) => ({ ...prev, ...userData }));
    updateRoadmap(roadmapData);
    setCurrentScreen('courses');
  };

  const handleLogout = () => {
    logout();
    setCurrentScreen('landing');
  };

  const navItems = isStaff
    ? [
        { id: 'dashboard', icon: Users, label: 'Cohort Analytics' },
        { id: 'placements', icon: Briefcase, label: 'Manage Placements' },
        { id: 'courses', icon: BookOpen, label: 'Course Channel' },
        { id: 'profile', icon: User, label: 'Staff Profile' },
      ]
    : [
        { id: 'dashboard', icon: LayoutDashboard, label: 'Readiness & Overview' },
        { id: 'courses', icon: BookOpen, label: 'Video Classes & Quiz' },
        { id: 'interviews', icon: Mic2, label: 'Mock Interview' },
        { id: 'resume', icon: FileText, label: 'ATS Resume Maker' },
        { id: 'study-plan', icon: Calendar, label: 'Study Plan' },
        { id: 'placements', icon: Briefcase, label: 'Placements' },
        { id: 'coding', icon: Code2, label: 'Code Lab' },
        { id: 'profile', icon: User, label: 'Profile' },
      ];

  const renderScreen = () => {
    switch (currentScreen) {
      case 'landing': return <LandingScreen onStart={() => setCurrentScreen('auth')} />;
      case 'auth': return <AuthScreen onSuccess={handleAuthSuccess} />;
      case 'onboarding': return <OnboardingScreen onComplete={handleOnboardingComplete} />;
      case 'dashboard': return <DashboardScreen onNavigate={(s) => setCurrentScreen(s as Screen)} />;
      case 'courses': return <CourseHubScreen />;
      case 'placements': return <PlacementScreen />;
      case 'interviews': return <InterviewScreen />;
      case 'coding': return <CodingScreen user={user} onComplete={() => setCurrentScreen('dashboard')} />;
      case 'resume': return <ResumeScreen />;
      case 'study-plan': return <StudyPlannerScreen />;
      case 'profile': return <ProfileScreen />;
      default: return <DashboardScreen onNavigate={(s) => setCurrentScreen(s as Screen)} />;
    }
  };

  const showNav = currentScreen !== 'landing' && currentScreen !== 'auth' && currentScreen !== 'onboarding';

  return (
    <div className="min-h-screen flex flex-col md:flex-row overflow-hidden bg-paper text-ink">
      <AnimatePresence>
        {showNav && (
          <>
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden fixed top-4 left-4 z-50 p-2 entry"
            >
              <Menu className="w-5 h-5" />
            </button>

            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              className={cn(
                "fixed md:relative z-50 h-full w-64 bg-paper-raised border-r border-line flex flex-col transition-transform duration-300",
                !isSidebarOpen && "-translate-x-full md:translate-x-0"
              )}
            >
              <div className="p-6 flex items-center justify-between border-b border-line">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-ink flex items-center justify-center">
                    <span className="text-bone font-display text-lg font-bold">A</span>
                  </div>
                  <div>
                    <h1 className="text-xl font-display font-semibold tracking-tight text-ink">Aspiro</h1>
                    <p className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                      {isStaff ? 'Faculty / Staff' : 'Student Studio'}
                    </p>
                  </div>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-muted">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 px-3 py-5 space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setCurrentScreen(item.id as Screen);
                      setIsSidebarOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all duration-150 group",
                      currentScreen === item.id
                        ? "bg-accent-soft text-accent font-semibold"
                        : "text-muted hover:text-ink hover:bg-paper"
                    )}
                  >
                    <item.icon className={cn(
                      "w-4 h-4 shrink-0",
                      currentScreen === item.id ? "text-accent" : "text-muted group-hover:text-ink"
                    )} />
                    <span className="text-[14px]">{item.label}</span>
                  </button>
                ))}
              </nav>

              <div className="p-4 border-t border-line">
                <div
                  onClick={handleLogout}
                  title="Sign out"
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-paper transition-colors cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-full bg-paper border border-line flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-muted" />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-semibold truncate">{user?.name || 'User'}</p>
                    <p className="text-xs text-muted truncate capitalize">{user?.role || 'student'} • Sign out</p>
                  </div>
                  <LogOut className="w-4 h-4 text-muted group-hover:text-ink transition-colors" />
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="flex-1 relative overflow-y-auto h-screen">
        {showNav && (
          <header className="sticky top-0 z-30 px-8 py-4 flex items-center justify-between bg-paper-raised/90 backdrop-blur-md border-b border-line">
            <div className="flex items-center gap-3 bg-paper border border-line rounded-full px-4 py-1.5 w-full max-w-md focus-within:border-accent transition-colors">
              <Search className="w-4 h-4 text-muted shrink-0" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter lectures or job roles..." 
                className="bg-transparent border-none outline-none text-sm w-full placeholder:text-muted/60"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-xs text-muted hover:text-ink">
                  Clear
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className={isStaff ? "tag-moss" : "tag-accent"}>
                {isStaff ? 'Faculty Portal' : `Streak: ${streak}d`}
              </span>
            </div>
          </header>
        )}

        <div className={cn("relative", showNav ? "p-6 md:p-8 max-w-7xl mx-auto" : "")}>
          <AnimatePresence mode="wait">
            <motion.div
              key={currentScreen}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              {renderScreen()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <CareerProvider>
      <AppContent />
    </CareerProvider>
  );
}
