import React, { useState } from 'react';
import { Upload, Trash2, Loader2, Plus } from 'lucide-react';
import { db } from '../lib/supabase';

const CreatePersona = ({ 
  setPersonas, 
  setCurrentPage, 
  FILE_UPLOAD_CONFIG,
  handleFileUpload,
  formatFileSize,
  getAcceptedFileTypes 
}) => {
  const [formData, setFormData] = useState({
    name: '',
    llm: '',
    role: '',
    knowledge_hub: '',
    traits: []
  });
  const [selectedTraits, setSelectedTraits] = useState({});
  const [customTraits, setCustomTraits] = useState({}); // New state for custom traits
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingBackstory, setIsGeneratingBackstory] = useState(false);

  // Updated trait categories with "Other" option
  const traitCategories = {
    'Personality Type': ['Introverted', 'Extroverted', 'Ambivert', 'Optimistic', 'Realistic', 'Cynical', 'Other'],
    'Cognitive Approach': ['Analytical', 'Creative', 'Strategic', 'Intuitive', 'Detail-oriented', 'Big-picture thinker', 'Other'],
    'Communication Style': ['Assertive', 'Passive', 'Persuasive', 'Diplomatic', 'Blunt', 'Humorous', 'Other'],
    'Emotional Tone': ['Calm', 'Passionate', 'Stoic', 'Empathetic', 'Playful', 'Anxious', 'Other'],
    'Problem-Solving Strategy': ['Logical', 'Experimental', 'Collaborative', 'Cautious', 'Decisive', 'Adaptive', 'Other'],
    'Motivations / Drives': ['Power', 'Curiosity', 'Recognition', 'Security', 'Achievement', 'Belonging', 'Other']
  };

  // Enhanced trait handling functions
  const handleTraitToggle = (category, trait) => {
    const key = `${category}-${trait}`;
    setSelectedTraits(prev => {
      const newTraits = { ...prev };
      if (newTraits[key]) {
        delete newTraits[key];
        // Also clear custom traits if unchecking "Other"
        if (trait === 'Other') {
          setCustomTraits(prevCustom => {
            const newCustom = { ...prevCustom };
            delete newCustom[category];
            return newCustom;
          });
        }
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

  const handleCustomTraitsChange = (category, value) => {
    setCustomTraits(prev => ({
      ...prev,
      [category]: value
    }));
  };

  // Enhanced file upload handler using the shared function
  const handleFileUploadEnhanced = async (event) => {
    if (!handleFileUpload) {
      // Fallback to simple upload if enhanced functions not available
      const files = Array.from(event.target.files);
      setUploadedFiles(prev => [...prev, ...files.map(file => ({
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        file,
        name: file.name,
        size: file.size,
        type: '.' + file.name.split('.').pop().toLowerCase(),
        uploadedAt: new Date().toISOString(),
        processed: false,
        extractedText: '',
        error: null
      }))]);
      return;
    }

    const { errors, processedFiles } = await handleFileUpload(
      event.target.files,
      uploadedFiles,
      setUploadedFiles,
      setFormData
    );
    
    if (errors && errors.length > 0) {
      alert('Upload errors:\n' + errors.join('\n'));
    } else if (processedFiles && processedFiles.length > 0) {
      alert(`Successfully uploaded ${processedFiles.length} files!`);
    }
    
    // Reset file input
    event.target.value = '';
  };

  // Generate backstory function
  const generateBackstory = async () => {
    setIsGeneratingBackstory(true);
    // Simulate AI backstory generation
    setTimeout(() => {
      const backstories = [
        `${formData.name} grew up in a family of engineers, developing a keen analytical mind and attention to detail. Their ${formData.role.toLowerCase()} stems from years of observing complex systems and finding elegant solutions to intricate problems.`,
        `With a background in creative arts and business strategy, ${formData.name} brings a unique perspective to their role as ${formData.role.toLowerCase()}. They believe in challenging conventional wisdom and pushing boundaries.`,
        `${formData.name} started their career in a completely different field before discovering their passion for ${formData.role.toLowerCase()}. This diverse background gives them an unconventional approach to problem-solving.`
      ];
      setFormData(prev => ({
        ...prev,
        knowledge_hub: backstories[Math.floor(Math.random() * backstories.length)]
      }));
      setIsGeneratingBackstory(false);
    }, 2000);
  };

  // Process custom traits when submitting
  const processAllTraits = () => {
    const allTraits = [];
    
    // Add regular selected traits
    Object.values(selectedTraits).forEach(trait => {
      if (trait.name === 'Other') {
        // For "Other" traits, split the custom input by commas
        const customTraitsList = customTraits[trait.category];
        if (customTraitsList && customTraitsList.trim()) {
          const individualTraits = customTraitsList.split(',').map(t => t.trim()).filter(t => t);
          individualTraits.forEach(customTrait => {
            allTraits.push({
              name: customTrait,
              category: trait.category,
              intensity: trait.intensity
            });
          });
        }
      } else {
        allTraits.push(trait);
      }
    });
    
    return allTraits;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.llm || !formData.role) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSaving(true);
    try {
      const newPersona = {
        name: formData.name,
        llm: formData.llm,
        role: formData.role,
        knowledge_hub: formData.knowledge_hub,
        traits: processAllTraits(), // Use the enhanced trait processing
        files: uploadedFiles.map(f => ({ 
          name: f.name, 
          size: f.size,
          type: f.type,
          processed: f.processed,
          extractedText: f.extractedText
        }))
      };

      const savedPersona = await db.createPersona(newPersona);
      setPersonas(prev => [savedPersona, ...prev]);
      
      // Reset form
      setFormData({ name: '', llm: '', role: '', knowledge_hub: '', traits: [] });
      setSelectedTraits({});
      setCustomTraits({}); // Reset custom traits
      setUploadedFiles([]);
      
      alert('Persona created successfully!');
      setCurrentPage('dashboard');
      
    } catch (error) {
      console.error('Error creating persona:', error);
      alert('Failed to create persona. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Create a New Persona</h2>
        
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

          {/* LLM Selection - Updated Order */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Choose an LLM *</label>
            <div className="space-y-2">
              {['ChatGPT (OpenAI)', 'Claude (Anthropic)', 'Gemini (Google)'].map(llm => (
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
              <h4 className="font-medium text-blue-900 mb-2">💡 Tip: How to Write an Effective Role/Function</h4>
              <p className="text-sm text-blue-800 mb-2">
                Describe the persona's role using a brief but purposeful phrase. Combine a title or identity with a functional goal or behavior.
              </p>
              <p className="text-sm text-blue-800 font-medium mb-1">[Who they are] + [What they're meant to do]</p>
              <div className="text-sm text-blue-700">
                <p><strong>Examples:</strong></p>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>"Product Manager who challenges assumptions and drives innovation"</li>
                  <li>"Skeptical scientist focused on disproving weak arguments"</li>
                  <li>"Charismatic team lead who mediates conflict and inspires alignment"</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Traits Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Traits Section</h3>
            <div className="p-4 bg-yellow-50 rounded-lg mb-4">
              <h4 className="font-medium text-yellow-900 mb-2">💡 Tip: Why Traits Matter</h4>
              <p className="text-sm text-yellow-800">
                While not required, carefully selecting traits will generate the best results because traits guide how the persona thinks, 
                communicates, and reacts in different situations. Use "Other" to add custom traits not listed.
              </p>
            </div>

            {Object.entries(traitCategories).map(([category, traits]) => (
              <div key={category} className="mb-6">
                <h4 className="font-medium text-gray-700 mb-3">{category}</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {traits.map(trait => {
                    const traitKey = `${category}-${trait}`;
                    const isSelected = selectedTraits[traitKey];
                    const isOther = trait === 'Other';
                    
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
                          <div className="ml-6 space-y-2">
                            <select
                              value={isSelected.intensity}
                              onChange={(e) => handleIntensityChange(traitKey, e.target.value)}
                              className="text-xs p-1 border border-gray-300 rounded w-full"
                            >
                              <option value="Weak">Weak</option>
                              <option value="Neutral">Neutral</option>
                              <option value="Strong">Strong</option>
                            </select>
                            
                            {isOther && (
                              <div>
                                <input
                                  type="text"
                                  value={customTraits[category] || ''}
                                  onChange={(e) => handleCustomTraitsChange(category, e.target.value)}
                                  placeholder="Enter custom traits separated by commas"
                                  className="text-xs p-2 border border-gray-300 rounded w-full"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                  Example: "sarcastic, witty, quick-thinking"
                                </p>
                              </div>
                            )}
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
              Use this space to enrich your persona with deeper context. Add backstory, demographics, 
              professional background, personal details, or any relevant information that shapes how 
              this persona thinks and responds. You can even upload documents or generate content using AI.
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
              <button
                type="button"
                onClick={generateBackstory}
                disabled={isGeneratingBackstory || !formData.name || !formData.role}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {isGeneratingBackstory ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                Generate Backstory
              </button>

              <label className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer">
                <Upload className="w-4 h-4 mr-2" />
                Upload Files
                <input
                  type="file"
                  multiple
                  accept={getAcceptedFileTypes ? getAcceptedFileTypes() : ".pdf,.txt,.docx,.md,.json,.csv,.rtf,.doc,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.xml,.js,.py,.java,.cpp,.html,.css,.sql"}
                  onChange={handleFileUploadEnhanced}
                  className="hidden"
                />
              </label>
            </div>

            {/* File Upload Status and Limits */}
            {FILE_UPLOAD_CONFIG && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 space-y-1">
                  <p><strong>Upload Limits:</strong></p>
                  <p>• Maximum {FILE_UPLOAD_CONFIG.maxFiles} files per persona</p>
                  <p>• {formatFileSize ? formatFileSize(FILE_UPLOAD_CONFIG.maxFileSize) : '10MB'} per file</p>
                  <p>• {formatFileSize ? formatFileSize(FILE_UPLOAD_CONFIG.maxTotalSize) : '50MB'} total per persona</p>
                  <p>• Supported types: Documents, PDFs, text files, code files</p>
                </div>
              </div>
            )}

            {uploadedFiles.length > 0 && (
              <div className="mb-4">
                <h4 className="font-medium text-gray-700 mb-2">Uploaded Files ({uploadedFiles.length}/{FILE_UPLOAD_CONFIG?.maxFiles || 20}):</h4>
                <div className="space-y-2">
                  {uploadedFiles.map((fileObj, index) => (
                    <div key={fileObj.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded border">
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{fileObj.name}</span>
                          <div className="flex items-center space-x-2">
                            {fileObj.processed ? (
                              <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">✓ Processed</span>
                            ) : fileObj.error ? (
                              <span className="text-xs text-red-600 bg-red-100 px-2 py-1 rounded">✗ Error</span>
                            ) : (
                              <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded">⋯ Processing</span>
                            )}
                            <span className="text-xs text-gray-500">
                              {formatFileSize ? formatFileSize(fileObj.size) : `${Math.round(fileObj.size / 1024)}KB`}
                            </span>
                          </div>
                        </div>
                        {fileObj.extractedText && (
                          <p className="text-xs text-gray-600 mt-1">
                            Text extracted: {fileObj.extractedText.substring(0, 100)}...
                          </p>
                        )}
                        {fileObj.error && (
                          <p className="text-xs text-red-600 mt-1">{fileObj.error}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setUploadedFiles(prev => prev.filter((_, i) => i !== index))}
                        className="ml-3 text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                
                {/* Total size indicator */}
                {FILE_UPLOAD_CONFIG && formatFileSize && (
                  <div className="mt-2 text-xs text-gray-600">
                    Total size: {formatFileSize(uploadedFiles.reduce((sum, f) => sum + f.size, 0))} / {formatFileSize(FILE_UPLOAD_CONFIG.maxTotalSize)}
                  </div>
                )}
              </div>
            )}

            <div className="text-right text-sm text-gray-500">
              {formData.knowledge_hub.length}/2500 characters
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-6">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-purple-600 text-white py-3 px-6 rounded-lg hover:bg-purple-700 disabled:bg-gray-400 transition-colors font-semibold flex items-center justify-center"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Persona...
                </>
              ) : (
                'Create Persona'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePersona;
