import type { AdminRole, RequestedExecRole } from '../types';

export const REQUESTED_ROLE_OPTIONS: Array<{ value: RequestedExecRole; label: string }> = [
  { value: 'President', label: 'President' },
  { value: 'Vice President', label: 'Vice President' },
  { value: 'Supervisor', label: 'Supervisor (Teacher)' },
  { value: 'societyMentor', label: 'Society Mentor' },
];

export function toAdminRole(requestedRole: RequestedExecRole | string): AdminRole | null {
  if (requestedRole === 'societyMentor' || requestedRole === 'Mentor') return 'Mentor';
  if (requestedRole === 'President') return 'President';
  if (requestedRole === 'Vice President') return 'Vice President';
  if (requestedRole === 'Supervisor') return 'Supervisor';
  return null;
}

export function formatRequestedRole(requestedRole: RequestedExecRole | string | undefined): string {
  if (!requestedRole) return 'Executive Role';
  if (requestedRole === 'societyMentor' || requestedRole === 'Mentor') return 'Society Mentor';
  if (requestedRole === 'Supervisor') return 'Supervisor (Teacher)';
  return requestedRole;
}
