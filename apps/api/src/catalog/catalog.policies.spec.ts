import { UserRole } from '../users/user-role.enum.js';
import { CatalogPolicy } from './catalog.policies.js';

const admin = { id: 1, username: 'admin@prueba.local', role: UserRole.Admin };
const manager = { id: 2, username: 'manager@prueba.local', role: UserRole.Manager };

describe('CatalogPolicy', () => {
  const policy = new CatalogPolicy();

  it('lets both roles read the catalog (HU-04 CA1, CA2)', () => {
    expect(policy.view(admin)).toBe(true);
    expect(policy.view(manager)).toBe(true);
  });

  it('lets only the admin create, edit and delete (HU-03 CA5, HU-04 CA4)', () => {
    expect(policy.manage(admin)).toBe(true);
    expect(policy.manage(manager)).toBe(false);
  });

  it('denies a guest everything', () => {
    expect(policy.view(null)).toBe(false);
    expect(policy.manage(null)).toBe(false);
  });
});
