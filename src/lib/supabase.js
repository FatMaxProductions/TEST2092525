// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://wjigajzuokltibgjwdcz.supabase.co'
const supabaseAnonKey = 'sb_publishable_p2gk5Z7nQ49hVLu3IzWs-Q_vpJe7coe'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})

// Database helper functions
export const db = {
  // Personas
  async getPersonas() {
    const { data, error } = await supabase
      .from('personas')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data || []
  },

  async createPersona(persona) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('personas')
      .insert([{ ...persona, user_id: user.id }])
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async updatePersona(id, updates) {
    const { data, error } = await supabase
      .from('personas')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async deletePersona(id) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { error } = await supabase
      .from('personas')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)
    
    if (error) throw error
  },

  async getPersonaById(personaId) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('personas')
      .select('*')
      .eq('id', personaId)
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('Error fetching persona by ID:', error)
      throw error
    }

    return data
  },

  // Environments
  async getEnvironments() {
    const { data, error } = await supabase
      .from('environments')
      .select(`
        *,
        environment_participants (
          persona_id,
          personas (id, name, llm, role, traits)
        )
      `)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    
    return data?.map(env => ({
      ...env,
      participants: env.environment_participants?.map(ep => ep.personas) || []
    })) || []
  },

  async createEnvironment(environment) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { participants, ...envData } = environment
    
    const { data: env, error: envError } = await supabase
      .from('environments')
      .insert([{ ...envData, user_id: user.id }])
      .select()
      .single()
    
    if (envError) throw envError

    if (participants?.length > 0) {
      const participantData = participants.map(p => ({
        environment_id: env.id,
        persona_id: p.id
      }))

      const { error: participantError } = await supabase
        .from('environment_participants')
        .insert(participantData)

      if (participantError) throw participantError
    }

    return env
  },

  async updateEnvironment(id, updates) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { participants, ...envData } = updates
    
    const { data, error } = await supabase
      .from('environments')
      .update(envData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()
    
    if (error) throw error

    if (participants !== undefined) {
      await supabase
        .from('environment_participants')
        .delete()
        .eq('environment_id', id)

      if (participants.length > 0) {
        const participantData = participants.map(participant => ({
          environment_id: id,
          persona_id: participant.id
        }))

        await supabase
          .from('environment_participants')
          .insert(participantData)
      }
    }

    return data
  },

  async deleteEnvironment(id) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    await supabase
      .from('environment_participants')
      .delete()
      .eq('environment_id', id)

    const { error } = await supabase
      .from('environments')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)
    
    if (error) throw error
  },

  // Simulations
  async getSimulations() {
    const { data, error } = await supabase
      .from('simulations')
      .select(`
        *,
        environments (id, name)
      `)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data || []
  },

  async createSimulation(simulation) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('simulations')
      .insert([{ ...simulation, user_id: user.id }])
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async updateSimulation(id, updates) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('simulations')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async deleteSimulation(id) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { error: messagesError } = await supabase
      .from('simulation_messages')
      .delete()
      .eq('simulation_id', id)

    if (messagesError) {
      console.error('Error deleting simulation messages:', messagesError)
      throw new Error(messagesError.message)
    }

    const { error } = await supabase
      .from('simulations')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)
    
    if (error) throw error
  },

  // Simulation Messages
  async createSimulationMessage(messageData) {
    const { data, error } = await supabase
      .from('simulation_messages')
      .insert([{
        simulation_id: messageData.simulation_id,
        persona_name: messageData.persona_name,
        message_type: messageData.message_type,
        content: messageData.content,
        timestamp: messageData.timestamp,
        created_at: new Date().toISOString()
      }])
      .select()
      .single()

    if (error) {
      console.error('Error creating simulation message:', error)
      throw new Error(error.message)
    }

    return data
  },

  async getSimulationMessages(simulationId) {
    const { data, error } = await supabase
      .from('simulation_messages')
      .select('*')
      .eq('simulation_id', simulationId)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Error getting simulation messages:', error)
      throw new Error(error.message)
    }

    return data || []
  },

  // API Keys
  async getApiKeys() {
    const { data, error } = await supabase
      .from('user_api_keys')
      .select('id, provider, created_at')
    
    if (error) throw error
    return data || []
  },

  async saveApiKey(provider, encryptedKey) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('user_api_keys')
      .upsert([
        { 
          provider, 
          encrypted_key: encryptedKey,
          user_id: user.id
        }
      ])
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async getApiKey(provider) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data, error } = await supabase
      .from('user_api_keys')
      .select('encrypted_key')
      .eq('provider', provider)
      .eq('user_id', user.id)
      .single()
    
    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error(`${provider} API key not found`)
      }
      throw error
    }
    return data?.encrypted_key
  },

  // User Profile Management
  async getUserProfile(userId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    
    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  async updateUserProfile(userId, updates) {
    const { data, error } = await supabase
      .from('profiles')
      .upsert([{ 
        id: userId, 
        ...updates,
        updated_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) throw error
    return data
  },

  async updateUserMetadata(updates) {
    const { data, error } = await supabase.auth.updateUser({
      data: updates
    })
    
    if (error) throw error
    return data
  },

  // User Account Deletion
  async deleteUserAccount() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    try {
      const { data: simulations } = await supabase
        .from('simulations')
        .select('id')
        .eq('user_id', user.id)
      
      if (simulations?.length > 0) {
        const simIds = simulations.map(sim => sim.id)
        await supabase
          .from('simulation_messages')
          .delete()
          .in('simulation_id', simIds)
      }

      const { data: environments } = await supabase
        .from('environments')
        .select('id')
        .eq('user_id', user.id)
      
      if (environments?.length > 0) {
        const envIds = environments.map(env => env.id)
        await supabase
          .from('environment_participants')
          .delete()
          .in('environment_id', envIds)
      }

      await supabase.from('simulations').delete().eq('user_id', user.id)
      await supabase.from('environments').delete().eq('user_id', user.id)
      await supabase.from('personas').delete().eq('user_id', user.id)
      await supabase.from('user_api_keys').delete().eq('user_id', user.id)
      await supabase.from('profiles').delete().eq('id', user.id)

      const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
      if (deleteError) {
        console.warn('Admin delete failed, attempting regular deletion:', deleteError)
        const { error } = await supabase.auth.signOut()
        if (error) throw error
      }

    } catch (error) {
      console.error('Error during account deletion:', error)
      throw new Error('Failed to delete account. Please try again or contact support.')
    }
  },

  // Bulk delete functions
  async deleteAllUserPersonas() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { error } = await supabase
      .from('personas')
      .delete()
      .eq('user_id', user.id)
    
    if (error) throw error
  },

  async deleteAllUserEnvironments() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data: environments } = await supabase
      .from('environments')
      .select('id')
      .eq('user_id', user.id)
    
    if (environments?.length > 0) {
      const envIds = environments.map(env => env.id)
      
      await supabase
        .from('environment_participants')
        .delete()
        .in('environment_id', envIds)
      
      await supabase
        .from('environments')
        .delete()
        .eq('user_id', user.id)
    }
  },

  async deleteAllUserSimulations() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User not authenticated')

    const { data: simulations } = await supabase
      .from('simulations')
      .select('id')
      .eq('user_id', user.id)
    
    if (simulations?.length > 0) {
      const simIds = simulations.map(sim => sim.id)
      
      await supabase
        .from('simulation_messages')
        .delete()
        .in('simulation_id', simIds)
    }

    const { error } = await supabase
      .from('simulations')
      .delete()
      .eq('user_id', user.id)
    
    if (error) throw error
  }
}

// Auth helper functions
export const auth = {
  async signUp(email, password, metadata = {}) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata
      }
    })
    
    if (error) throw error
    return data
  },

  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    
    if (error) throw error
    return data
  },

  async signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },

  async getUser() {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error) throw error
    return user
  },

  onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange(callback)
  }
}

// Utility functions
export const utils = {
  encryptApiKey(key) {
    return btoa(key)
  },

  decryptApiKey(encryptedKey) {
    try {
      return atob(encryptedKey)
    } catch {
      return null
    }
  }
}
