// Database Integration Utilities
// utils/database.js

import { supabase } from '../lib/supabase';

export const db = {
  // Personas
  async getPersonas() {
    const { data, error } = await supabase
      .from('personas')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async createPersona(persona) {
    const { data, error } = await supabase
      .from('personas')
      .insert([persona])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updatePersona(id, updates) {
    const { data, error } = await supabase
      .from('personas')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deletePersona(id) {
    const { error } = await supabase
      .from('personas')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Environments
  async getEnvironments() {
    const { data, error } = await supabase
      .from('environments')
      .select(`
        *,
        environment_participants (
          persona_id,
          personas (*)
        )
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    // Transform the data to include participants directly
    return (data || []).map(env => ({
      ...env,
      participants: env.environment_participants?.map(ep => ep.personas) || []
    }));
  },

  async createEnvironment(environment) {
    const { participants, ...envData } = environment;
    
    // First create the environment
    const { data: newEnv, error: envError } = await supabase
      .from('environments')
      .insert([envData])
      .select()
      .single();
    
    if (envError) throw envError;

    // Then create the participant relationships
    if (participants && participants.length > 0) {
      const participantData = participants.map(participant => ({
        environment_id: newEnv.id,
        persona_id: participant.id
      }));

      const { error: participantError } = await supabase
        .from('environment_participants')
        .insert(participantData);
      
      if (participantError) throw participantError;
    }

    return newEnv;
  },

  async updateEnvironment(id, updates) {
    const { participants, ...envData } = updates;
    
    const { data, error } = await supabase
      .from('environments')
      .update(envData)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;

    // Update participants if provided
    if (participants !== undefined) {
      // Delete existing participants
      await supabase
        .from('environment_participants')
        .delete()
        .eq('environment_id', id);

      // Add new participants
      if (participants.length > 0) {
        const participantData = participants.map(participant => ({
          environment_id: id,
          persona_id: participant.id
        }));

        await supabase
          .from('environment_participants')
          .insert(participantData);
      }
    }

    return data;
  },

  async deleteEnvironment(id) {
    // Delete participants first (due to foreign key constraint)
    await supabase
      .from('environment_participants')
      .delete()
      .eq('environment_id', id);

    const { error } = await supabase
      .from('environments')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Simulations
  async getSimulations() {
    const { data, error } = await supabase
      .from('simulations')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async createSimulation(simulation) {
    const { data, error } = await supabase
      .from('simulations')
      .insert([simulation])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateSimulation(id, updates) {
    const { data, error } = await supabase
      .from('simulations')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteSimulation(id) {
    const { error } = await supabase
      .from('simulations')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // API Keys
  async getApiKeys() {
    const { data, error } = await supabase
      .from('user_api_keys')
      .select('provider, masked_key')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async saveApiKey(provider, key) {
    // First, delete any existing key for this provider
    await supabase
      .from('user_api_keys')
      .delete()
      .eq('provider', provider);

    // Then insert the new key
    const { error } = await supabase
      .from('user_api_keys')
      .insert([{
        provider,
        encrypted_key: key, // In production, this should be encrypted
        masked_key: '••••••••'
      }]);
    
    if (error) throw error;
  },

  async deleteApiKey(provider) {
    const { error } = await supabase
      .from('user_api_keys')
      .delete()
      .eq('provider', provider);
    
    if (error) throw error;
  },

  // User profile methods (if needed)
  async updateUserProfile(userId, updates) {
    const { data, error } = await supabase
      .from('profiles')
      .upsert([{ id: userId, ...updates }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getUserProfile(userId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error; // Ignore "not found" errors
    return data;
  }
};