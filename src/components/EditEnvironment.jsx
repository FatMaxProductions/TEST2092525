import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, X, Loader2, Eye, EyeOff } from 'lucide-react';
import { db } from '../lib/supabase';

const EditEnvironment = ({ 
  environments, 
  setEnvironments, 
  personas,
  setCurrentPage,
  environmentId // We'll get this from routing eventually
}) => {
  const [environment, setEnvironment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    participants: [],
    interaction_mode: '',
    word_limit: 200,
    starting_prompt: '',
    human_moderator: false
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  // Load environment data on mount
  useEffect(() => {
    const loadEnvironment = () => {
      const foundEnvironment = environments.find(env => env.id === environmentId);
      if (!foundEnvironment) {
        setError('Environment not found');
        setLoading(false);
        return;
      }

      setEnvironment(foundEnvironment);
      
      // Populate form data
      setFormData({
        name: foundEnvironment.name || '',
        description: foundEnvironment.description || '',
        participants: foundEnvironment.participants || [],
        interaction_mode: foundEnvironment.interaction_mode || '',
        word_limit: foundEnvironment.word_limit || 200,
        starting_prompt: foundEnvironment.starting_prompt || '',
        human_moderator: foundEnvironment.human_moderator || false
      });
      
      setLoading(false);
    };

    loadEnvironment();
  }, [environmentId, environments]);

  const handleParticipantToggle = (persona) => {
    setFormData(prev => ({
      ...prev,
      participants: prev.participants.some(p => p.id === persona.id)
        ? prev.participants.filter(p => p.id !== persona.id)
        : [...prev.participants, persona]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.interaction_mode || formData.participants.length === 0) {
      setError('Please fill in required fields and select at least one participant');
      return;
    }

    setIsSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      const updatedEnvironment = {
        name: formData.name,
        description: formData.description,
        interaction_mode: formData.interaction_mode,
        word_limit: formData.word_limit,
        starting_prompt: formData.starting_prompt,
        human_moderator: formData.human_moderator
        // Note: participants are handled separately in the database
      };

      const savedEnvironment = await db.updateEnvironment(environment.id, updatedEnvironment);
      
      // Update the local state with the full participant data
      const updatedEnvWithParticipants = {
        ...savedEnvironment,
        participants: formData.participants
      };
      
      setEnvironments(prev => 
        prev.map(env => env.id === environment.id ? updatedEnvWithParticipants : env)
      );
      
      setSuccess('Environment updated successfully!');
      
      // Navigate back after a short delay
      setTimeout(() => {
        setCurrentPage('environment-list');
      }, 1500);
      
    } catch (error) {
      console.error('Error updating environment:', error);
      setError('Failed to update environment. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setCurrentPage('environment-list');
  };

  // Clear messages after 5 seconds
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading environment...</p>
        </div>
      </div>
    );
  }

  if (error && !environment) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-red-800 mb-4">Environment Not Found</h2>
          <p className="text-red-600 mb-6">The environment you're trying to edit could not be found.</p>
          <button
            onClick={() => setCurrentPage('environment-list')}
            className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors"
          >
            Back to Environments
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Alert Messages */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800">{error}</p>
        </div>
      )}
      
      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800">{success}</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setCurrentPage('environment-list')}
              className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Environments
            </button>
            <div>
              <h2 className="text-3xl font-bold text-gray-800">Edit Environment</h2>
              <p className="text-gray-600">Modify "{environment?.name}" settings</p>
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleCancel}
              disabled={isSaving}
              className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-400 transition-colors"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </button>
          </div>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Environment Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Environment Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder='e.g., "Team Brainstorm" or "Interrogation Room"'
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description (optional)</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Optional context or notes"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows="3"
            />
          </div>

          {/* Choose Participants */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Choose Participants *</label>
            {personas.length === 0 ? (
              <div className="p-4 bg-yellow-50 rounded-lg">
                <p className="text-yellow-800">No personas available. Please create some personas first.</p>
                <button
                  type="button"
                  onClick={() => setCurrentPage('create-persona')}
                  className="mt-2 text-yellow-600 hover:text-yellow-800 underline"
                >
                  Create a persona now
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {personas.map(persona => (
                  <label key={persona.id} className="flex items-start p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={formData.participants.some(p => p.id === persona.id)}
                      onChange={() => handleParticipantToggle(persona)}
                      className="mr-3 mt-1"
                    />
                    <div className="flex-1">
                      <h4 className="font-medium">{persona.name}</h4>
                      <p className="text-sm text-gray-600">{persona.role}</p>
                      <p className="text-sm text-gray-500">{persona.llm}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Interaction Mode */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Conversation Flow *</label>
            <div className="space-y-2">
              <label className="flex items-start">
                <input
                  type="radio"
                  name="interaction_mode"
                  value="auto-loop"
                  checked={formData.interaction_mode === 'auto-loop'}
                  onChange={(e) => setFormData(prev => ({ ...prev, interaction_mode: e.target.value }))}
                  className="mr-3 mt-1"
                  required
                />
                <div>
                  <span className="font-medium">Auto-loop</span>
                  <p className="text-sm text-gray-600">Personas talk to each other automatically</p>
                </div>
              </label>
              <label className="flex items-start">
                <input
                  type="radio"
                  name="interaction_mode"
                  value="manual"
                  checked={formData.interaction_mode === 'manual'}
                  onChange={(e) => setFormData(prev => ({ ...prev, interaction_mode: e.target.value }))}
                  className="mr-3 mt-1"
                />
                <div>
                  <span className="font-medium">Manual</span>
                  <p className="text-sm text-gray-600">User controls who speaks next</p>
                </div>
              </label>
              <label className="flex items-start">
                <input
                  type="radio"
                  name="interaction_mode"
                  value="mixed"
                  checked={formData.interaction_mode === 'mixed'}
                  onChange={(e) => setFormData(prev => ({ ...prev, interaction_mode: e.target.value }))}
                  className="mr-3 mt-1"
                />
                <div>
                  <span className="font-medium">Mixed</span>
                  <p className="text-sm text-gray-600">User and AI personas both participate</p>
                </div>
              </label>
            </div>
          </div>

          {/* Word Limit */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Limit AI Responses</label>
            <div className="space-y-3">
              <input
                type="range"
                min="50"
                max="500"
                value={formData.word_limit}
                onChange={(e) => setFormData(prev => ({ ...prev, word_limit: parseInt(e.target.value) }))}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-gray-600">
                <span>50 words (short sentence)</span>
                <span className="font-medium">{formData.word_limit} words</span>
                <span>500 words (full response)</span>
              </div>
            </div>
          </div>

          {/* Starting Prompt */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Starting Prompt (optional)</label>
            <textarea
              value={formData.starting_prompt}
              onChange={(e) => setFormData(prev => ({ ...prev, starting_prompt: e.target.value }))}
              placeholder="Set the opening scenario..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows="3"
            />
            <div className="mt-2 text-sm text-gray-600">
              <p className="font-medium mb-1">Examples:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>"You've just been hired. The team is skeptical."</li>
                <li>"There's been a breach in the system. Respond."</li>
                <li>"You're meeting for the first time to plan a heist."</li>
              </ul>
            </div>
          </div>

          {/* Human Moderator */}
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.human_moderator}
                onChange={(e) => setFormData(prev => ({ ...prev, human_moderator: e.target.checked }))}
                className="mr-3"
              />
              <span className="font-medium">Enable Human Moderator</span>
            </label>
            <p className="text-sm text-gray-600 ml-6">Allows user to interject and control turn order</p>
          </div>

          {/* Preview Participants */}
          {formData.participants.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 mb-4"
              >
                {showPreview ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                {showPreview ? 'Hide Preview' : 'Preview Participants'}
              </button>

              {showPreview && (
                <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                  <h4 className="font-medium text-gray-800">Selected Participants:</h4>
                  {formData.participants.map(persona => (
                    <div key={persona.id} className="bg-white p-4 rounded-lg border border-gray-200">
                      <div className="flex justify-between items-start mb-2">
                        <h5 className="font-semibold">{persona.name}</h5>
                        <span className="text-sm text-gray-500">{persona.llm}</span>
                      </div>
                      <p className="text-sm text-gray-700 mb-2"><strong>Role:</strong> {persona.role}</p>
                      {persona.traits && persona.traits.length > 0 && (
                        <div className="mb-2">
                          <strong className="text-sm">Traits:</strong>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {persona.traits.map((trait, i) => (
                              <span key={i} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                                {trait.name} ({trait.intensity})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {persona.knowledge_hub && (
                        <p className="text-sm text-gray-600">
                          <strong>Knowledge:</strong> {persona.knowledge_hub.substring(0, 300)}
                          {persona.knowledge_hub.length > 300 && '...'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-6 flex space-x-4">
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors font-semibold flex items-center justify-center"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating Environment...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Update Environment
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={isSaving}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditEnvironment;