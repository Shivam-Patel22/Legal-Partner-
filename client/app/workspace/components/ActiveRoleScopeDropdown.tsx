'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PlatformRole, UserSession } from './dashboards/types';

export const ROLE_DETAILS: Record<
  PlatformRole,
  { name: string; badge: string; category: string }
> = {
  SUPER_ADMIN: {
    name: 'Super Administrator',
    badge: 'Root Governance',
    category: 'System Governance',
  },
  PLATFORM_ADMIN: {
    name: 'Platform Administrator',
    badge: 'Super Admin',
    category: 'System Governance',
  },
  RECRUITER: {
    name: 'Recruiter',
    badge: 'Placement Lead',
    category: 'Placement Operations',
  },
  SENIOR_CONSULTANT: {
    name: 'Senior Consultant',
    badge: 'Senior Placement Lead',
    category: 'Placement Operations',
  },
  CONSULTANT: {
    name: 'Consultant',
    badge: 'Lateral Consultant',
    category: 'Placement Operations',
  },
  RESEARCH_ANALYST: {
    name: 'Research Analyst',
    badge: 'Market Intelligence',
    category: 'Market Intelligence',
  },
  ACCOUNT_MANAGER: {
    name: 'Client Account Manager',
    badge: 'Partner Relations',
    category: 'Client Relations',
  },
  FIRM_USER: {
    name: 'Law Firm Hiring Committee',
    badge: 'AmLaw / Magic Circle Portal',
    category: 'External Portals',
  },
  CANDIDATE: {
    name: 'Candidate Confidential Portal',
    badge: 'Confidential Portal',
    category: 'External Portals',
  },
  COMPLIANCE_OFFICER: {
    name: 'Compliance & Ethics Officer',
    badge: 'SRA & Bar Compliance',
    category: 'Governance & Ethics',
  },
};

const ALL_ROLES: PlatformRole[] = [
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'CONSULTANT',
  'RESEARCH_ANALYST',
  'ACCOUNT_MANAGER',
  'FIRM_USER',
  'CANDIDATE',
  'COMPLIANCE_OFFICER',
];

interface ActiveRoleScopeDropdownProps {
  activeRole: PlatformRole;
  user: UserSession | null;
  onRoleChange: (role: PlatformRole) => void;
}

export function ActiveRoleScopeDropdown({
  activeRole,
  user,
  onRoleChange,
}: ActiveRoleScopeDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const isPrivileged = user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN';

  // Compute strictly authorized roles for the current user
  const authorizedRoles: PlatformRole[] = React.useMemo(() => {
    if (!user) return [activeRole];
    if (isPrivileged) {
      return ALL_ROLES;
    }
    // Non-admin users are strictly authorized only for their own assigned role
    return [user.role];
  }, [user, isPrivileged, activeRole]);

  // Current role metadata
  const currentMeta = ROLE_DETAILS[activeRole] || {
    name: activeRole.replace(/_/g, ' '),
    badge: 'Active Role',
    category: 'Standard',
  };

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  // Set focused index when dropdown opens
  useEffect(() => {
    if (isOpen) {
      const idx = authorizedRoles.indexOf(activeRole);
      setFocusedIndex(idx >= 0 ? idx : 0);
    } else {
      setFocusedIndex(-1);
    }
  }, [isOpen, activeRole, authorizedRoles]);

  // Scroll focused option into view
  useEffect(() => {
    if (isOpen && focusedIndex >= 0 && optionsRef.current[focusedIndex]) {
      optionsRef.current[focusedIndex]?.scrollIntoView({
        block: 'nearest',
      });
    }
  }, [focusedIndex, isOpen]);

  const handleSelectRole = useCallback(
    (role: PlatformRole) => {
      onRoleChange(role);
      setIsOpen(false);
      triggerRef.current?.focus();
    },
    [onRoleChange]
  );

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        break;

      case 'Tab':
        setIsOpen(false);
        break;

      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % authorizedRoles.length);
        break;

      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + authorizedRoles.length) % authorizedRoles.length);
        break;

      case 'Home':
        e.preventDefault();
        setFocusedIndex(0);
        break;

      case 'End':
        e.preventDefault();
        setFocusedIndex(authorizedRoles.length - 1);
        break;

      case 'Enter':
      case ' ':
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < authorizedRoles.length) {
          handleSelectRole(authorizedRoles[focusedIndex]);
        }
        break;
    }
  };

  return (
    <div className="relative" ref={containerRef} onKeyDown={handleKeyDown}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        id="active-role-scope-button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls="active-role-scope-menu"
        aria-label={`Active Role Scope: ${currentMeta.name}`}
        className="hidden md:flex items-center gap-2 pl-3 pr-2.5 py-1 bg-[#F8FAFC] hover:bg-[#F1F5F9] rounded border border-[#E2E8F0] hover:border-[#CBD5E1] transition-all cursor-pointer select-none focus:outline-none focus:ring-1 focus:ring-[#14213D]"
        title={
          isPrivileged
            ? 'Switch active role scope view'
            : `Role scope locked to ${user?.role || 'authorized account'}`
        }
      >
        <div className="flex flex-col text-right">
          <span className="text-[10px] uppercase font-semibold text-[#64748B] tracking-wider leading-none mb-0.5">
            Active Role Scope
          </span>
          <span className="text-xs font-semibold text-[#14213D] leading-tight flex items-center justify-end gap-1">
            {currentMeta.name}
            {!isPrivileged && (
              <span className="text-[9px] text-[#64748B]" title="Authorized account scope">
                🔒
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center justify-center text-[#64748B] pl-0.5">
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-[#14213D]' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Dropdown Popover */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="active-role-scope-menu"
            role="listbox"
            aria-label="Active Role Scope Options"
            aria-activedescendant={
              focusedIndex >= 0 ? `role-option-${authorizedRoles[focusedIndex]}` : undefined
            }
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="absolute right-0 mt-1.5 w-80 bg-white border border-[#E2E8F0] rounded-lg shadow-elevated py-2 z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="px-3.5 pb-2 mb-1 border-b border-[#F1F5F9] flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Active Role Scope
                </span>
                <span className="text-[11px] text-[#94A3B8]">
                  {isPrivileged
                    ? 'Switch platform perspective'
                    : 'Authorized account scope'}
                </span>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  isPrivileged
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {isPrivileged ? 'Admin Preview' : 'Authorized'}
              </span>
            </div>

            {/* List of Authorized Roles */}
            <div className="max-h-80 overflow-y-auto px-1 space-y-0.5">
              {authorizedRoles.map((role, idx) => {
                const config = ROLE_DETAILS[role] || {
                  name: role,
                  badge: 'Standard',
                  category: 'General',
                };
                const isSelected = role === activeRole;
                const isFocused = idx === focusedIndex;

                return (
                  <button
                    key={role}
                    ref={(el) => {
                      optionsRef.current[idx] = el;
                    }}
                    type="button"
                    id={`role-option-${role}`}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={isFocused ? 0 : -1}
                    onClick={() => handleSelectRole(role)}
                    onMouseEnter={() => setFocusedIndex(idx)}
                    className={`w-full text-left px-3 py-2 rounded-md transition-all flex items-center justify-between cursor-pointer focus:outline-none ${
                      isSelected
                        ? 'bg-[#14213D] text-white shadow-sm'
                        : isFocused
                        ? 'bg-[#F1F5F9] text-[#14213D]'
                        : 'text-[#14213D] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span
                        className={`text-xs font-semibold ${
                          isSelected ? 'text-white' : 'text-[#14213D]'
                        }`}
                      >
                        {config.name}
                      </span>
                      <span
                        className={`text-[10px] truncate max-w-[210px] ${
                          isSelected ? 'text-slate-300' : 'text-[#64748B]'
                        }`}
                      >
                        {config.badge}
                      </span>
                    </div>

                    {isSelected && (
                      <svg
                        className="w-4 h-4 text-white shrink-0 ml-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.5"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Footer Governance Note */}
            <div className="px-3.5 pt-2 mt-1 border-t border-[#F1F5F9] bg-[#F8FAFC] -mb-2 pb-2">
              <p className="text-[10px] text-[#64748B] flex items-center gap-1.5">
                <svg
                  className="w-3.5 h-3.5 text-[#94A3B8] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                <span>
                  {isPrivileged
                    ? 'Preview mode. Backend RBAC strictly enforced.'
                    : 'Scope locked to verified account permissions.'}
                </span>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
