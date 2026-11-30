import { supabase } from '../config/database';
import { Lead, Contact, Company, Deal } from '../types/crm.types';

export class CrmRepository {
  // --- LEADS ---
  async getLeads(orgId: string): Promise<Lead[]> {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('organizationId', orgId);
    if (error) throw error;
    return data as Lead[];
  }
  
  async createLead(data: Omit<Lead, 'id' | 'createdAt' | 'updatedAt'>): Promise<Lead> {
    const { data: newLead, error } = await supabase
      .from('leads')
      .insert([data])
      .select()
      .single();
    if (error) throw error;
    return newLead as Lead;
  }
  
  async updateLead(id: string, orgId: string, data: Partial<Lead>): Promise<void> {
    const { error } = await supabase
      .from('leads')
      .update(data)
      .eq('id', id)
      .eq('organizationId', orgId);
    if (error) throw error;
  }
  
  async deleteLead(id: string, orgId: string): Promise<void> {
    const { error } = await supabase
      .from('leads')
      .delete()
      .eq('id', id)
      .eq('organizationId', orgId);
    if (error) throw error;
  }

  // --- COMPANIES ---
  async getCompanies(orgId: string): Promise<Company[]> {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('organizationId', orgId);
    if (error) throw error;
    return data as Company[];
  }
  
  async createCompany(data: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>): Promise<Company> {
    const { data: newCompany, error } = await supabase
      .from('companies')
      .insert([data])
      .select()
      .single();
    if (error) throw error;
    return newCompany as Company;
  }
  
  async updateCompany(id: string, orgId: string, data: Partial<Company>): Promise<void> {
    const { error } = await supabase
      .from('companies')
      .update(data)
      .eq('id', id)
      .eq('organizationId', orgId);
    if (error) throw error;
  }
  
  async deleteCompany(id: string, orgId: string): Promise<void> {
    const { error } = await supabase
      .from('companies')
      .delete()
      .eq('id', id)
      .eq('organizationId', orgId);
    if (error) throw error;
  }

  // --- CONTACTS ---
  async getContacts(orgId: string): Promise<Contact[]> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('organizationId', orgId);
    if (error) throw error;
    return data as Contact[];
  }
  
  async createContact(data: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>): Promise<Contact> {
    const { data: newContact, error } = await supabase
      .from('contacts')
      .insert([data])
      .select()
      .single();
    if (error) throw error;
    return newContact as Contact;
  }
  
  async updateContact(id: string, orgId: string, data: Partial<Contact>): Promise<void> {
    const { error } = await supabase
      .from('contacts')
      .update(data)
      .eq('id', id)
      .eq('organizationId', orgId);
    if (error) throw error;
  }
  
  async deleteContact(id: string, orgId: string): Promise<void> {
    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('id', id)
      .eq('organizationId', orgId);
    if (error) throw error;
  }

  // --- DEALS ---
  async getDeals(orgId: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .eq('organizationId', orgId);
    if (error) throw error;
    return data as Deal[];
  }
  
  async createDeal(data: Omit<Deal, 'id' | 'createdAt' | 'updatedAt'>): Promise<Deal> {
    const { data: newDeal, error } = await supabase
      .from('deals')
      .insert([data])
      .select()
      .single();
    if (error) throw error;
    return newDeal as Deal;
  }
  
  async updateDeal(id: string, orgId: string, data: Partial<Deal>): Promise<void> {
    const { error } = await supabase
      .from('deals')
      .update(data)
      .eq('id', id)
      .eq('organizationId', orgId);
    if (error) throw error;
  }
  
  async deleteDeal(id: string, orgId: string): Promise<void> {
    const { error } = await supabase
      .from('deals')
      .delete()
      .eq('id', id)
      .eq('organizationId', orgId);
    if (error) throw error;
  }
}

export const crmRepository = new CrmRepository();
