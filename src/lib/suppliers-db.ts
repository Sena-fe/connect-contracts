// Supplier master data is the first piece saved in the database; contracts and workflows still use session demo data and link by supplier name.
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { SUPPLIER_PROFILES } from '@/data/contracts';

export type SupplierProfile = (typeof SUPPLIER_PROFILES)[number];
export type SupplierInput = Pick<SupplierProfile, 'name' | 'category' | 'headquarters' | 'owner' | 'contact' | 'contactRole' | 'email'>;

type Row = { id: string; name: string; category: string; headquarters: string; relationship_since: string; owner: string; contact: string; contact_role: string; email: string; financial_health: number; cyber_exposure: number; esg_rating: number };
const fromRow = (r: Row): SupplierProfile => ({ id: r.id, name: r.name, category: r.category, headquarters: r.headquarters, relationshipSince: r.relationship_since, owner: r.owner, contact: r.contact, contactRole: r.contact_role, email: r.email, financialHealth: r.financial_health, cyberExposure: r.cyber_exposure, esgRating: r.esg_rating } as SupplierProfile);

export function supplierInputErrors(input: SupplierInput, existing: SupplierProfile[], selfId?: string): string[] {
  const errors: string[] = [];
  const name = input.name.trim();
  if (name.length < 2) errors.push('Enter a supplier name.');
  if (existing.some(s => s.id !== selfId && s.name.trim().toLowerCase() === name.toLowerCase())) errors.push('A supplier with this name already exists.');
  if (!input.category.trim()) errors.push('Choose a category.');
  if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.push('Enter a valid email address.');
  return errors;
}
export function nextSupplierId(existing: SupplierProfile[]): string {
  const max = existing.reduce((m, s) => Math.max(m, Number(s.id.replace(/\D/g, '')) || 0), 200);
  return `S-${max + 1}`;
}

export const suppliersQuery = queryOptions({
  queryKey: ['suppliers'],
  queryFn: async () => {
    const { data, error } = await supabase.from('suppliers').select('*').order('id');
    if (error) throw error;
    return (data as Row[]).map(fromRow);
  },
});

/** Saved suppliers; shows the built-in samples until the saved list arrives. */
export function useSuppliers() {
  const q = useQuery(suppliersQuery);
  return { suppliers: q.data ?? SUPPLIER_PROFILES, loaded: q.isSuccess, error: q.error };
}

const clean = (i: SupplierInput) => ({ name: i.name.trim(), category: i.category.trim(), headquarters: i.headquarters.trim(), owner: i.owner.trim(), contact: i.contact.trim(), contact_role: i.contactRole.trim(), email: i.email.trim() });

export function useSaveSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input, isNew }: { id: string; input: SupplierInput; isNew: boolean }) => {
      const { error } = isNew
        ? await supabase.from('suppliers').insert({ id, ...clean(input) })
        : await supabase.from('suppliers').update(clean(input)).eq('id', id);
      if (error) throw new Error(error.code === '23505' ? 'A supplier with this name already exists.' : error.message);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  });
}
