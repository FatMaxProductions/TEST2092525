import React, { useState } from 'react';
import { ArrowLeft, Users, Trash2, Edit, Search, Plus, Loader2 } from 'lucide-react';
import { db } from '../lib/supabase';

const PersonaList = ({ 
  personas, 
  setPersonas, 
  setCurrentPage,
  setCurrentPersonaId,  
  setPreviousPage,     
  previousPage,
  loading 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLLM, setFilterLLM] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [isDeleting, setIsDeleting] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Filter and sort personas
  const filteredPersonas = personas
    .filter(persona => {
      const matchesSearch = persona.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           persona.role.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesLLM = filterLLM === 'all' || persona.llm === filterLLM;
      return matchesSearch && matchesLLM;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'llm':
          return a.llm.localeCompare(b.llm);
        case 'created_at':
        default:
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      }
    });

  // Get unique LLMs for filter
  const availableLLMs = [...new Set(personas.map(p => p.llm))];

  const handleDeletePersona = async (persona) => {
    if (!window.confirm(`Are you sure you want to delete "${persona.name}"? This cannot be undone.`)) {
      return;
    }

    setIsDeleting(persona.id);
    setError(null);
    
    try {
      await db.deletePersona(persona.id);
      setPersonas(prev => prev.filter(p => p.id !== persona.id));
      setSuccess(`"${persona.name}" deleted successfully!`);
    } catch (error) {
      console.error('Error deleting persona:', error);
      setError(`Failed to delete "${persona.name}". Please try again.`);
    } finally {
      setIsDeleting(null);
    }
  };

  // Clear messages after 5 seconds
  React.useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  return (
    <div className="max-w-6xl mx-auto p-6">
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

      <div className="bg-white rounded-xl shadow-lg border border-gray-200">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <button
                button onClick={() => setCurrentPage(previousPage || 'dashboard')}
                className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to {previousPage === 'profile' ? 'Profile' : 'Dashboard'}
              </button>
              <div className="flex items-center">
                <Users className="w-8 h-8 text-purple-600 mr-3" />
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">Your Personas</h2>
                  <p className="text-gray-600">{filteredPersonas.length} of {personas.length} personas</p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setCurrentPage('create-persona')}
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create New Persona
            </button>
          </div>

          {/* Search and Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search personas by name or role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            
            <div className="flex gap-3">
              <select
                value={filterLLM}
                onChange={(e) => setFilterLLM(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="all">All LLMs</option>
                {availableLLMs.map(llm => (
                  <option key={llm} value={llm}>{llm}</option>
                ))}
              </select>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="created_at">Sort by: Newest</option>
                <option value="name">Sort by: Name</option>
                <option value="llm">Sort by: LLM</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
              <span className="ml-3 text-gray-600">Loading personas...</span>
            </div>
          ) : filteredPersonas.length === 0 ? (
            <div className="text-center py-12">
              {personas.length === 0 ? (
                <>
                  <Users className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">No Personas Yet</h3>
                  <p className="text-gray-500 mb-6">Create your first persona to get started with AI simulations.</p>
                  <button
                    onClick={() => setCurrentPage('create-persona')}
                    className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Create Your First Persona
                  </button>
                </>
              ) : (
                <>
                  <Search className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">No Matches Found</h3>
                  <p className="text-gray-500">Try adjusting your search or filter criteria.</p>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPersonas.map((persona) => (
                <div key={persona.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow group">
                  {/* Persona Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center text-white text-lg font-bold">
                        {persona.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">{persona.name}</h3>
                        <p className="text-sm text-gray-500">{persona.llm}</p>
                      </div>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => {
                          setCurrentPersonaId(persona.id);
                          setPreviousPage(previousPage || 'dashboard');
                          setCurrentPage('edit-persona');
                        }}
                        className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit persona"
                     >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeletePersona(persona)}
                        disabled={isDeleting === persona.id}
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Delete persona"
                      >
                        {isDeleting === persona.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Role */}
                  <div className="mb-4">
                    <p className="text-sm text-gray-700 line-clamp-3">{persona.role}</p>
                  </div>

                  {/* Traits */}
                  {persona.traits && persona.traits.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-gray-600 mb-2">PERSONALITY TRAITS</h4>
                      <div className="flex flex-wrap gap-1">
                        {persona.traits.slice(0, 4).map((trait, index) => (
                          <span
                            key={index}
                            className={`text-xs px-2 py-1 rounded-full ${
                              trait.intensity === 'Strong'
                                ? 'bg-red-100 text-red-700'
                                : trait.intensity === 'Weak'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {trait.name}
                          </span>
                        ))}
                        {persona.traits.length > 4 && (
                          <span className="text-xs text-gray-500 px-2 py-1">
                            +{persona.traits.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Knowledge Hub Preview */}
                  {persona.knowledge_hub && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-gray-600 mb-2">KNOWLEDGE HUB</h4>
                      <p className="text-xs text-gray-600 line-clamp-3">
                        {persona.knowledge_hub.substring(0, 150)}
                        {persona.knowledge_hub.length > 150 && '...'}
                      </p>
                    </div>
                  )}

                  {/* Files */}
                  {persona.files && persona.files.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-gray-600 mb-2">FILES ATTACHED</h4>
                      <p className="text-xs text-gray-500">{persona.files.length} file(s) uploaded</p>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="pt-4 border-t border-gray-100 flex justify-between items-center text-xs text-gray-500">
                    <span>
                      Created {persona.created_at ? new Date(persona.created_at).toLocaleDateString() : 'Unknown'}
                    </span>
                    <div className="flex items-center space-x-2">
                      {persona.llm === 'ChatGPT (OpenAI)' && <span className="w-2 h-2 bg-green-500 rounded-full"></span>}
                      {persona.llm === 'Claude (Anthropic)' && <span className="w-2 h-2 bg-orange-500 rounded-full"></span>}
                      {persona.llm === 'Gemini (Google)' && <span className="w-2 h-2 bg-blue-500 rounded-full"></span>}
                      <span>{persona.llm.split(' ')[0]}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary Footer */}
        {!loading && filteredPersonas.length > 0 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-xl">
            <div className="flex flex-col sm:flex-row justify-between items-center text-sm text-gray-600">
              <p>
                Showing {filteredPersonas.length} of {personas.length} personas
                {searchTerm && ` matching "${searchTerm}"`}
                {filterLLM !== 'all' && ` using ${filterLLM}`}
              </p>
              
              {personas.length > 0 && (
                <div className="flex items-center space-x-4 mt-2 sm:mt-0">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span className="text-xs">OpenAI: {personas.filter(p => p.llm.includes('OpenAI')).length}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                    <span className="text-xs">Claude: {personas.filter(p => p.llm.includes('Anthropic')).length}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span className="text-xs">Gemini: {personas.filter(p => p.llm.includes('Google')).length}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PersonaList;
