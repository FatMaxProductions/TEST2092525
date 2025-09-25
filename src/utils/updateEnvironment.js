// Add this method to your db object in src/lib/supabase.js or wherever your database methods are

const updateEnvironment = async (environmentId, environmentData) => {
  try {
    // Update the environment record
    const { data, error } = await supabase
      .from('environments')
      .update({
        name: environmentData.name,
        description: environmentData.description,
        interaction_mode: environmentData.interaction_mode,
        word_limit: environmentData.word_limit,
        starting_prompt: environmentData.starting_prompt,
        human_moderator: environmentData.human_moderator,
        updated_at: new Date().toISOString()
      })
      .eq('id', environmentId)
      .select()
      .single();

    if (error) {
      console.error('Error updating environment:', error);
      throw new Error(error.message);
    }

    return data;
  } catch (error) {
    console.error('Error in updateEnvironment:', error);
    throw error;
  }
};

// Export this function with your other database methods
export { updateEnvironment };