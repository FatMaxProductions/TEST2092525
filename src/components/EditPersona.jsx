import React, { useState, useEffect } from 'react';
import { ArrowLeft, Upload, Trash2, Loader2, Save, X } from 'lucide-react';
import { db } from '../lib/supabase';

const EditPersona = ({ 
  personas, 
  setPersonas, 
  setCurrentPage,
  // We'll get the persona ID from the URL params eventually
  // For now, we'll expect it to be passed as a prop
  personaId 
}) => {
  const [persona, setPersona] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    llm: '',
    role: '',
    knowledge_hub: '',
    traits: []
  });
  const [selectedTraits, setSelectedTraits] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const traitCategories = {
    'Personality Type': ['Introverted', 'Extroverted', 'Ambivert', 'Optimistic', 'Realistic', 'Cynical'],
    'Cognitive Approach': ['Analytical', 'Creative', 'Strategic', 'Intuitive', 'Detail-oriented', 'Big-picture thinker'],
    'Communication Style': ['Assertive', 'Passive', 'Persuasive', 'Diplomatic', 'Blunt', 'Humorous'],
    'Emotional Tone': ['Calm', 'Passionate', 'Stoic', 'Empathetic', 'Playful', 'Anxious'],
    'Problem-Solving Strategy': ['Logical', 'Experimental', 'Collaborative', 'Cautious', 'Decisive', 'Adaptive'],
    'Motivations / Drives': ['Power', 'Curiosity', 'Recognition', 'Security', 'Achievement', 'Belonging']
  };

  // Load persona data on mount
  useEffect(() => {
    const loadPersona = () => {
      const foundPersona = personas.find(p => p.id === personaId);
      if (!foundPersona) {
        setError('Persona not found');
        setLoading(false);
        return;
      }

      setPersona(foundPersona);
      
      // Populate form data
      setFormData({
        name: foundPersona.name || '',
        llm: foundPersona.llm || '',
        role: foundPersona.role || '',
        knowledge_hub: foundPersona.knowledge_hub || '',
        traits: foundPersona.traits || []
      });

      // Populate selected traits
      const traitsObj = {};
      if (foundPersona.traits) {
        foundPersona.traits.forEach(trait => {
          const key = `${trait.category}-${trait.name}`;
          traitsObj[key] = trait;
        });
      }
      setSelectedTraits(traitsObj);

      // Populate uploaded files
      setUploadedFiles(foundPersona.files || []);
      
      setLoading(false);
    };

    loadPersona();
  }, [personaId, personas]);

  const handleTraitToggle = (category, trait) => {
    const key = `${category}-${trait}`;
    setSelectedTraits(prev => {
      const newTraits = { ...prev };
      if (newTraits[key]) {
        delete newTraits[key];
      } else {
        newTraits[key] = { name: trait, category, intensity: 'Neutral' };
      }
      return newTraits;
    });
  };

  const handleIntensityChange = (traitKey, intensity) => {
    setSelectedTraits(prev => ({
      ...prev,
      [traitKey]: { ...prev[traitKey], intensity }
    }));
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    const newFiles = files.map(file => ({ name: file.name, size: file.size }));
    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  const handleRemoveFile = (indexToRemove) => {
    setUploadedFiles(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.llm || !formData.role) {
      setError('Please fill in all required fields');
      return;
    }

    setIsSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      const updatedPersona = {
        name: formData.name,
        llm: formData.llm,
        role: formData.role,
        knowledge_hub: formData.knowledge_hub,
        traits: Object.values(selectedTraits),
        files: uploadedFiles
      };

      const savedPersona = await db.updatePersona(persona.id, updatedPersona);
      
      // Update the local state
      setPersonas(prev => 
        prev.map(p => p.id === persona.id ? { ...savedPersona, traits: updatedPersona.traits, files: updatedPersona.files } : p)
      );
      
      setSuccess('Persona updated successfully!');
      
      // Navigate back after a short delay
      setTimeout(() => {
        setCurrentPage('persona-list');
      }, 1500);
      
    } catch (error) {
      console.error('Error updating persona:', error);
      setError('Failed to update persona. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setCurrentPage('persona-list');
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
          <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading persona...</p>
        </div>
      </div>
    );
  }

  if (error && !persona) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-red-800 mb-4">Persona Not Found</h2>
          <p className="text-red-600 mb-6">The persona you're trying to edit could not be found.</p>
          <button
            onClick={() => setCurrentPage('persona-list')}
            className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors"
          >
            Back to Personas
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
              onClick={() => setCurrentPage('persona-list')}
              className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Personas
            </button>
            <div>
              <h2 className="text-3xl font-bold text-gray-800">Edit Persona</h2>
              <p className="text-gray-600">Modify "{persona?.name}" settings</p>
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
          {/* Name Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Type here"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>

          {/* LLM Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Choose an LLM *</label>
            <div className="space-y-2">
              {['ChatGPT (OpenAI)', 'Gemini (Google)', 'Claude (Anthropic)'].map(llm => (
                <label key={llm} className="flex items-center">
                  <input
                    type="radio"
                    name="llm"
                    value={llm}
                    checked={formData.llm === llm}
                    onChange={(e) => setFormData(prev => ({ ...prev, llm: e.target.value }))}
                    className="mr-3"
                    required
                  />
                  <span>{llm}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Role/Function */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Role / Function *</label>
            <textarea
              value={formData.role}
              onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value }))}
              placeholder="Creative strategist who challenges assumptions"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              rows="3"
              required
            />
            <div className="mt-2 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Tip: How to Write an Effective Role/Function</h4>
              <p className="text-sm text-blue-800 mb-2">
                Describe the persona's role using a brief but purposeful phrase. Combine a title or identity with a functional goal or behavior.
              </p>
              <p className="text-sm text-blue-800 font-medium mb-1">[Who they are] + [What they're meant to do]</p>
            </div>
          </div>

          {/* Traits Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Traits Section</h3>
            <div className="p-4 bg-yellow-50 rounded-lg mb-4">
              <h4 className="font-medium text-yellow-900 mb-2">Tip: Why Traits Matter</h4>
              <p className="text-sm text-yellow-800">
                Carefully selecting traits will generate the best results because traits guide how the persona thinks, 
                communicates, and reacts in different situations.
              </p>
            </div>

            {Object.entries(traitCategories).map(([category, traits]) => (
              <div key={category} className="mb-6">
                <h4 className="font-medium text-gray-700 mb-3">{category}</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {traits.map(trait => {
                    const traitKey = `${category}-${trait}`;
                    const isSelected = selectedTraits[traitKey];
                    
                    return (
                      <div key={trait} className="space-y-2">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={!!isSelected}
                            onChange={() => handleTraitToggle(category, trait)}
                            className="mr-2"
                          />
                          <span className="text-sm">{trait}</span>
                        </label>
                        
                        {isSelected && (
                          <div className="ml-6">
                            <select
                              value={isSelected.intensity}
                              onChange={(e) => handleIntensityChange(traitKey, e.target.value)}
                              className="text-xs p-1 border border-gray-300 rounded"
                            >
                              <option value="Weak">Weak</option>
                              <option value="Neutral">Neutral</option>
                              <option value="Strong">Strong</option>
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Knowledge Hub */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Knowledge Hub</label>
            <p className="text-sm text-gray-600 mb-4">
              Use this space to enrich your persona with deeper context. You can write a custom backstory, 
              add key facts, paste relevant information, or upload documents.
            </p>
            
            <textarea
              value={formData.knowledge_hub}
              onChange={(e) => setFormData(prev => ({ ...prev, knowledge_hub: e.target.value }))}
              placeholder="Write a custom backstory or key information..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent mb-4"
              rows="6"
              maxLength="2500"
            />
            
            <div className="flex space-x-4 mb-4">
              <label className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer">
                <Upload className="w-4 h-4 mr-2" />
                Upload Files
                <input
                  type="file"
                  multiple
                  accept=".pdf,.txt,.docx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="mb-4">
                <h4 className="font-medium text-gray-700 mb-2">Files:</h4>
                <div className="space-y-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-right text-sm text-gray-500">
              {formData.knowledge_hub.length}/2500 characters
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-6 flex space-x-4">
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 bg-purple-600 text-white py-3 px-6 rounded-lg hover:bg-purple-700 disabled:bg-gray-400 transition-colors font-semibold flex items-center justify-center"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating Persona...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Update Persona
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

export default EditPersona;