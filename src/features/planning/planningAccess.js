// created by Lakshit Desai
import { useAuthStore } from '../../store/stores';

export function usePlanningAccess() {
  const user = useAuthStore(state => state.user);
  const roles = useAuthStore(state => state.roles);
  const names = [...(roles || []), user?.role]
    .filter(Boolean)
    .map(role => String(role).toLowerCase());
  const superAdmin = names.includes('super_admin');
  const providerAdmin = !superAdmin && names.includes('provider_admin');
  const provider = !superAdmin && (providerAdmin || names.includes('member'));
  const explicit =
    user?.can_approve ?? user?.is_approver ?? user?.permissions?.can_approve;
  return {
    provider,
    providerAdmin,
    approver:
      provider &&
      (typeof explicit === 'boolean'
        ? explicit
        : providerAdmin || names.includes('approver')),
  };
}
