import React, { useState } from 'react';
import { ArrowLeft, MessageCircle, Trash2, Edit, Search, Plus, Loader2, Play, Calendar, Clock } from 'lucide-react';
import { db } from '../lib/supabase';

const SimulationList = ({ 
  simulations, 
  setSimulations, 
  setCurrentPage,
  previousPage,
  loading 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [isDeleting, setIsDeleting] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Filter and sort simulations
  const filteredSimulations = simulations
    .filter(simulation => {
      const matchesSearch = simulation.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           simulation.environment?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           simulation.description?.toLowerCase().includes(searchTerm.toLowerCase());
      
      // For now, treat all simulations as 'completed' since we don't have status tracking yet
      const matchesStatus = filterStatus === 'all' || filterStatus === 'completed';
      
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        case 'environment':
          return (a.environment?.name || '').localeCompare(b.environment?.name || '');
        case 'messages':
          return (b.message_count || 0) - (a.message_count || 0);
        case 'created_at':
        default:
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      }
    });

  const handleDeleteSimulation = async (simulation) => {
    if (!window.confirm(`Are you sure you want to delete this simulation? All conversation history will be lost. This cannot be undone.`)) {
      return;
    }

    setIsDeleting(simulation.id);
    setError(null);
    
    try {
      await db.deleteSimulation(simulation.id);
      setSimulations(prev => prev.filter(sim => sim.id !== simulation.id));
      setSuccess(`Simulation deleted successfully!`);
    } catch (error) {
      console.error('Error deleting simulation:', error);
      setError(`Failed to delete simulation. Please try again.`);
    } finally {
      setIsDeleting(null);
    }
  };

  const formatDuration = (startTime, endTime) => {
    if (!startTime) return 'Unknown';
    
    const start = new Date(startTime);
    const end = endTime ? new Date(endTime) : new Date();
    const diffMs = end - start;
    
    if (diffMs < 60000) return `${Math.floor(diffMs / 1000)}s`;
    if (diffMs < 3600000) return `${Math.floor(diffMs / 60000)}m`;
    return `${Math.floor(diffMs / 3600000)}h ${Math.floor((diffMs % 3600000) / 60000)}m`;
  };

  const getStatusColor = (status = 'completed') => {
    switch (status) {
      case 'running': return 'bg-green-100 text-green-700';
      case 'paused': return 'bg-yellow-100 text-yellow-700';
      case 'completed': return 'bg-blue-100 text-blue-700';
      case 'error': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusDisplayName = (status = 'completed') => {
    switch (status) {
      case 'running': return 'Running';
      case 'paused': return 'Paused';
      case 'completed': return 'Completed';
      case 'error': return 'Error';
      default: return 'Completed';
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
                <MessageCircle className="w-8 h-8 text-green-600 mr-3" />
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">Your Simulations</h2>
                  <p className="text-gray-600">{filteredSimulations.length} of {simulations.length} simulations</p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setCurrentPage('simulation')}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus className="w-4 h-4 mr-2" />
              Start New Simulation
            </button>
          </div>

          {/* Search and Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search simulations by name or environment..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
            
            <div className="flex gap-3">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="running">Running</option>
                <option value="paused">Paused</option>
              </select>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="created_at">Sort by: Newest</option>
                <option value="name">Sort by: Name</option>
                <option value="environment">Sort by: Environment</option>
                <option value="messages">Sort by: Messages</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-green-600" />
              <span className="ml-3 text-gray-600">Loading simulations...</span>
            </div>
          ) : filteredSimulations.length === 0 ? (
            <div className="text-center py-12">
              {simulations.length === 0 ? (
                <>
                  <MessageCircle className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">No Simulations Yet</h3>
                  <p className="text-gray-500 mb-6">Start your first AI simulation to see conversation history and analytics here.</p>
                  <button
                    onClick={() => setCurrentPage('simulation')}
                    className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Start Your First Simulation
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
            <div className="space-y-4">
              {filteredSimulations.map((simulation) => (
                <div key={simulation.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow group">
                  <div className="flex items-start justify-between">
                    {/* Simulation Info */}
                    <div className="flex-1">
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-r from-green-600 to-blue-600 rounded-full flex items-center justify-center text-white flex-shrink-0">
                          <MessageCircle className="w-6 h-6" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="text-lg font-semibold text-gray-800 truncate">
                              {simulation.name || `Simulation #${simulation.id.slice(-6)}`}
                            </h3>
                            <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(simulation.status)}`}>
                              {getStatusDisplayName(simulation.status)}
                            </span>
                          </div>
                          
                          {simulation.environment && (
                            <p className="text-sm text-gray-600 mb-2">
                              <strong>Environment:</strong> {simulation.environment.name}
                            </p>
                          )}
                          
                          {simulation.description && (
                            <p className="text-sm text-gray-700 mb-3 line-clamp-2">
                              {simulation.description}
                            </p>
                          )}
                          
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-gray-600">
                            <div className="flex items-center space-x-1">
                              <Calendar className="w-3 h-3" />
                              <span>
                                {simulation.created_at 
                                  ? new Date(simulation.created_at).toLocaleDateString()
                                  : 'Unknown date'
                                }
                              </span>
                            </div>
                            
                            <div className="flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>
                                {formatDuration(simulation.started_at, simulation.ended_at)}
                              </span>
                            </div>
                            
                            <div className="flex items-center space-x-1">
                              <MessageCircle className="w-3 h-3" />
                              <span>{simulation.message_count || 0} messages</span>
                            </div>
                            
                            <div className="flex items-center space-x-1">
                              <Play className="w-3 h-3" />
                              <span>{simulation.participant_count || 0} participants</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
                      <button
                        onClick={() => {
                          // TODO: Implement view/resume functionality
                          alert('View simulation functionality coming soon!');
                        }}
                        className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="View simulation"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          // TODO: Implement export functionality
                          alert('Export functionality coming soon!');
                        }}
                        className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Export simulation"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteSimulation(simulation)}
                        disabled={isDeleting === simulation.id}
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Delete simulation"
                      >
                        {isDeleting === simulation.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Participants Preview */}
                  {simulation.participants && simulation.participants.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <h4 className="text-xs font-medium text-gray-600 mb-2">PARTICIPANTS</h4>
                      <div className="flex flex-wrap gap-2">
                        {simulation.participants.map((participant, index) => (
                          <div key={index} className="flex items-center space-x-1 bg-gray-100 rounded-full px-2 py-1">
                            <div className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                              {participant.name ? participant.name.charAt(0).toUpperCase() : '?'}
                            </div>
                            <span className="text-xs text-gray-700">
                              {participant.name || 'Unknown'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary Footer */}
        {!loading && filteredSimulations.length > 0 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-xl">
            <div className="flex flex-col sm:flex-row justify-between items-center text-sm text-gray-600">
              <p>
                Showing {filteredSimulations.length} of {simulations.length} simulations
                {searchTerm && ` matching "${searchTerm}"`}
              </p>
              
              {simulations.length > 0 && (
                <div className="flex items-center space-x-4 mt-2 sm:mt-0">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span className="text-xs">Completed: {simulations.filter(s => !s.status || s.status === 'completed').length}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span className="text-xs">Total Messages: {simulations.reduce((sum, s) => sum + (s.message_count || 0), 0)}</span>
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

export default SimulationList;
