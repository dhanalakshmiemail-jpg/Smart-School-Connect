import { BookOpenCheck, ClipboardList, LayoutDashboard, ListChecks, MessageSquare, Sparkles, TrendingUp, UserRound, Users, Bell, type LucideIcon } from 'lucide-react';
import type { Role } from '../../types';

export interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean }

export const navFor = (role: Role): NavItem[] => {
  switch (role) {
    case 'teacher':
      return [
        { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/homework', label: 'Homework', icon: BookOpenCheck },
        { to: '/classes', label: 'Classes', icon: Users },
        { to: '/messages', label: 'Messages', icon: MessageSquare },
        { to: '/ai', label: 'AI Assistant', icon: Sparkles },
        { to: '/profile', label: 'Profile', icon: UserRound },
      ];
    case 'parent':
      return [
        { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/assignments', label: 'Assignments', icon: ClipboardList },
        { to: '/progress', label: 'Released & progress', icon: TrendingUp },
        { to: '/messages', label: 'Messages', icon: MessageSquare },
        { to: '/ai', label: 'AI Helper', icon: Sparkles },
        { to: '/profile', label: 'Profile', icon: UserRound },
      ];
    default:
      return [
        { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/todo', label: 'My homework', icon: ListChecks },
        { to: '/updates', label: 'Updates', icon: Bell },
        { to: '/ai', label: 'AI Study Helper', icon: Sparkles },
        { to: '/profile', label: 'Profile', icon: UserRound },
      ];
  }
};

export const notificationLink = (type: string, role: Role): string => {
  if (type === 'message') return role === 'student' ? '/updates' : '/messages';
  if (type === 'task') return role === 'teacher' ? '/homework' : role === 'parent' ? '/assignments' : '/todo';
  if (type === 'release') return role === 'parent' ? '/progress' : '/todo';
  return role === 'teacher' ? '/homework' : role === 'parent' ? '/progress' : '/todo';
};

export const roleLabel: Record<Role, string> = { teacher: 'Teacher', parent: 'Parent', student: 'Student' };
