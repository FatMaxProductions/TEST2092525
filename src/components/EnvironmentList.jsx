import React, { useState } from 'react';
import { ArrowLeft, Settings, Trash2, Edit, Search, Plus, Loader2, Users } from 'lucide-react';
import { db } from '../lib/supabase';

const EnvironmentList = ({ 
  environments, 
  setEnvironments, 
  setCurrentPage,
  setCurrentEnvironmentId,
  setPreviousPage,
  previousPage,
  loading 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [isDeleting, setIsDeleting] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Filter and sort environments
  const filteredEnvironments = environments
    .filter(env => {
      const matchesSearch = env.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (env.description && env.description.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesMode = filterMode === 'all' || env.interaction_mode === filterMode;
      return matchesSearch && matchesMode;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'participants':
          return (b.participants?.length || 0) - (a.participants?.length || 0);
        case 'interaction_mode':
          return a.interaction_mode.localeCompare(b.interaction_mode);
        case 'created_at':
        default:
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      }
    });

  // Get unique interaction modes for filter
  const availableModes = [...new Set(environments.map(env => env.interaction_mode))];

  const handleDeleteEnvironment = async (environment) => {
    if (!window.confirm(`Are you sure you want to delete "${environment.name}"? This will also remove all associated simulations. This cannot be undone.`)) {
      return;
    }

    setIsDeleting(environment.id);
    setError(null);
    
    try {
      await db.deleteEnvironment(environment.id);
      setEnvironments(prev => prev.filter(env => env.id !== environment.id));
      setSuccess(`"${environment.name}" deleted successfully!`);
    } catch (error) {
      console.error('Error deleting environment:', error);
      setError(`Failed to delete "${environment.name}". Please try again.`);
    } finally {
      setIsDeleting(null);
    }
  };

  const getModeDisplayName = (mode) => {
    switch (mode) {
      case 'auto-loop': return 'Auto-loop';
      case 'manual': return 'Manual';
      case 'mixed': return 'Mixed';
      default: return mode;
    }
  };

  const getModeColor = (mode) => {
    switch (mode) {
      case 'auto-loop': return 'bg-green-100 text-green-700';
      case 'manual': return 'bg-blue-100 text-blue-700';
      case 'mixed': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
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
                onClick={() => setCurrentPage(previousPage || 'dashboard')}
                className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to {previousPage === 'profile' ? 'Profile' : 'Dashboard'}
              </button>
              <div className="flex items-center">
                <Settings className="w-8 h-8 text-blue-600 mr-3" />
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">Your Environments</h2>
                  <p className="text-gray-600">{filteredEnvironments.length} of {environments.length} environments</p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setCurrentPage('create-environment')}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create New Environment
            </button>
          </div>

          {/* Search and Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search environments by name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div className="flex gap-3">
              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Modes</option>
                {availableModes.map(mode => (
                  <option key={mode} value={mode}>{getModeDisplayName(mode)}</option>
                ))}
              </select>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="created_at">Sort by: Newest</option>
                <option value="name">Sort by: Name</option>
                <option value="participants">Sort by: Participants</option>
                <option value="interaction_mode">Sort by: Mode</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <span className="ml-3 text-gray-600">Loading environments...</span>
            </div>
          ) : filteredEnvironments.length === 0 ? (
            <div className="text-center py-12">
              {environments.length === 0 ? (
                <>
                  <Settings className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">No Environments Yet</h3>
                  <p className="text-gray-500 mb-6">Create your first environment to start running AI simulations.</p>
                  <button
                    onClick={() => setCurrentPage('create-environment')}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Create Your First Environment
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
              {filteredEnvironments.map((environment) => (
                <div key={environment.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow group">
                  {/* Environment Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-green-600 rounded-full flex items-center justify-center text-white">
                        <Settings className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-gray-800 truncate">{environment.name}</h3>
                        <span className={`text-xs px-2 py-1 rounded-full ${getModeColor(environment.interaction_mode)}`}>
                          {getModeDisplayName(environment.interaction_mode)}
                        </span>
                      </div>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
  onClick={() => {
    setCurrentEnvironmentId(environment.id);
    setPreviousPage(previousPage || 'dashboard');
    setCurrentPage('edit-environment');
  }}
  className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
  title="Edit environment"
>
  <Edit className="w-4 h-4" />
</button>
                      <button
                        onClick={() => handleDeleteEnvironment(environment)}
                        disabled={isDeleting === environment.id}
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Delete environment"
                      >
                        {isDeleting === environment.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  {environment.description && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-700 line-clamp-2">{environment.description}</p>
                    </div>
                  )}

                  {/* Participants */}
                  <div className="mb-4">
                    <h4 className="text-xs font-medium text-gray-600 mb-2">PARTICIPANTS ({environment.participants?.length || 0})</h4>
                    {environment.participants && environment.participants.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {environment.participants.slice(0, 3).map((participant, index) => (
                          <div key={index} className="flex items-center space-x-1 bg-gray-100 rounded-full px-2 py-1">
                            <div className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                              {participant.name ? participant.name.charAt(0).toUpperCase() : '?'}
                            </div>
                            <span className="text-xs text-gray-700 truncate max-w-[60px]">
                              {participant.name || 'Unknown'}
                            </span>
                          </div>
                        ))}
                        {environment.participants.length > 3 && (
                          <span className="text-xs text-gray-500 px-2 py-1">
                            +{environment.participants.length - 3} more
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 italic">No participants assigned</p>
                    )}
                  </div>

                  {/* Settings Summary */}
                  <div className="mb-4">
                    <h4 className="text-xs font-medium text-gray-600 mb-2">CONFIGURATION</h4>
                    <div className="space-y-1 text-xs text-gray-600">
                      <div className="flex justify-between">
                        <span>Word Limit:</span>
                        <span className="font-medium">{environment.word_limit || 200} words</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Human Moderator:</span>
                        <span className={`font-medium ${environment.human_moderator ? 'text-green-600' : 'text-gray-500'}`}>
                          {environment.human_moderator ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Starting Prompt Preview */}
                  {environment.starting_prompt && (
                    <div className="mb-4">
                      <h4 className="text-xs font-medium text-gray-600 mb-2">STARTING PROMPT</h4>
                      <p className="text-xs text-gray-600 line-clamp-2 bg-gray-50 p-2 rounded">
                        "{environment.starting_prompt.substring(0, 100)}
                        {environment.starting_prompt.length > 100 && '..."'}
                      </p>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="pt-4 border-t border-gray-100 flex justify-between items-center text-xs text-gray-500">
                    <span>
                      Created {environment.created_at ? new Date(environment.created_at).toLocaleDateString() : 'Unknown'}
                    </span>
                    <div className="flex items-center space-x-1">
                      <Users className="w-3 h-3" />
                      <span>{environment.participants?.length || 0}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary Footer */}
        {!loading && filteredEnvironments.length > 0 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-xl">
            <div className="flex flex-col sm:flex-row justify-between items-center text-sm text-gray-600">
              <p>
                Showing {filteredEnvironments.length} of {environments.length} environments
                {searchTerm && ` matching "${searchTerm}"`}
                {filterMode !== 'all' && ` in ${getModeDisplayName(filterMode)} mode`}
              </p>
              
              {environments.length > 0 && (
                <div className="flex items-center space-x-4 mt-2 sm:mt-0">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span className="text-xs">Auto-loop: {environments.filter(env => env.interaction_mode === 'auto-loop').length}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span className="text-xs">Manual: {environments.filter(env => env.interaction_mode === 'manual').length}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                    <span className="text-xs">Mixed: {environments.filter(env => env.interaction_mode === 'mixed').length}</span>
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

export default EnvironmentList;
