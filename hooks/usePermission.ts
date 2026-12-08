"use client";
import { useSelector } from 'react-redux';
import { usePermission as usePackagePermission, Permission } from '@aimk/permissions';
import type { RootState } from '@/lib/store';

export function usePermission() {
  const permissions = useSelector((state: RootState) => state.authReducer?.permissions) || [];
  const { can, isSuperAdmin } = usePackagePermission(permissions as any);

  return {
    can,
    permissions,
    isSuperAdmin,
    hasPermission: (permission: Permission) => can(permission),
  };
}
