import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { db } from '../lib/supabase';

const CreateEnvironment = ({ personas, setEnvironments, setCurrentPage }) => {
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
      alert('Please fill in required fields and select at least one participant');
      return;
    }

    setIsSaving(true);
    try {
      const newEnvironment = {
        name: formData.name,
        description: formData.description,
        interaction_mode: formData.interaction_mode,
        word_limit: formData.word_limit,
        starting_prompt: formData.starting_prompt,
        human_moderator: formData.human_moderator,
        participants: formData.participants
      };

      const savedEnvironment = await db.createEnvironment(newEnvironment);
      savedEnvironment.participants = formData.participants;
      setEnvironments(prev => [savedEnvironment, ...prev]);
      
      setFormData({
        name: '',
        description: '',
        participants: [],
        interaction_mode: '',
        word_limit: 200,
        starting_prompt: '',
        human_moderator: false
      });
      
      alert('Environment created successfully!');
      setCurrentPage('dashboard');
      
    } catch (error) {
      console.error('Error creating environment:', error);
      alert('Failed to create environment. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Create a New Environment</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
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

          <div className="pt-6">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors font-semibold flex items-center justify-center"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Environment...
                </>
              ) : (
                'Create Environment'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateEnvironment;