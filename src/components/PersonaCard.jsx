import React from 'react';
import { FileText, Eye, Edit } from 'lucide-react';

const PersonaCard = ({ 
  persona, 
  setCurrentPersonaId, 
  setCurrentPage,
  formatFileSize
}) => {
  
  const handleViewDetails = () => {
    setCurrentPersonaId(persona.id);
    setCurrentPage('persona-detail');
  };

  const handleEditPersona = (e) => {
    e.stopPropagation(); // Prevent triggering the card click
    setCurrentPersonaId(persona.id);
    setCurrentPage('edit-persona');
  };

  const getTotalFileSize = () => {
    if (!persona.files || persona.files.length === 0) return 0;
    return persona.files.reduce((sum, file) => sum + (file.size || 0), 0);
  };

  return (
    <div 
      className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all duration-200 cursor-pointer group relative"
      onClick={handleViewDetails}
    >
      {/* Header with Avatar and Actions */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center text-white text-lg font-bold mr-4">
            {persona.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-semibold text-gray-800 truncate group-hover:text-purple-600 transition-colors">
              {persona.name}
            </h3>
            <p className="text-sm text-gray-500">{persona.llm}</p>
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleViewDetails}
            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={handleEditPersona}
            className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
            title="Edit Persona"
          >
            <Edit className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Role Preview */}
      <div className="mb-4">
        <p className="text-sm text-gray-700 line-clamp-2 leading-relaxed">
          {persona.role}
        </p>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="text-lg font-semibold text-gray-800">
            {persona.traits ? persona.traits.length : 0}
          </div>
          <div className="text-xs text-gray-500">Traits</div>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="text-lg font-semibold text-gray-800">
            {persona.files ? persona.files.length : 0}
          </div>
          <div className="text-xs text-gray-500">Files</div>
        </div>
      </div>

      {/* Traits Preview */}
      {persona.traits && persona.traits.length > 0 && (
        <div className="mb-4">
          <div className="text-xs text-gray-500 mb-2">Key Traits:</div>
          <div className="flex flex-wrap gap-1">
            {persona.traits.slice(0, 3).map((trait, index) => (
              <span
                key={index}
                className={`px-2 py-1 rounded-full text-xs ${
                  trait.intensity === 'Strong'
                    ? 'bg-red-100 text-red-600'
                    : trait.intensity === 'Weak'
                    ? 'bg-gray-100 text-gray-600'
                    : 'bg-blue-100 text-blue-600'
                }`}
              >
                {trait.name}
              </span>
            ))}
            {persona.traits.length > 3 && (
              <span className="px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-500">
                +{persona.traits.length - 3} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Files Preview */}
      {persona.files && persona.files.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
            <span>Uploaded Files:</span>
            <span>
              {formatFileSize ? formatFileSize(getTotalFileSize()) : `${Math.round(getTotalFileSize() / 1024)}KB`}
            </span>
          </div>
          <div className="space-y-1">
            {persona.files.slice(0, 2).map((file, index) => (
              <div key={file.id || index} className="flex items-center justify-between text-xs">
                <div className="flex items-center min-w-0 flex-1">
                  <FileText className="w-3 h-3 text-gray-400 mr-1 flex-shrink-0" />
                  <span className="truncate text-gray-600">{file.name}</span>
                </div>
                <span className="text-gray-400 ml-2">
                  {formatFileSize ? formatFileSize(file.size) : `${Math.round(file.size / 1024)}KB`}
                </span>
              </div>
            ))}
            {persona.files.length > 2 && (
              <div className="text-xs text-gray-500 text-center pt-1">
                +{persona.files.length - 2} more files
              </div>
            )}
          </div>
        </div>
      )}

      {/* Knowledge Hub Indicator */}
      {persona.knowledge_hub && (
        <div className="mb-4">
          <div className="text-xs text-gray-500 mb-2">Knowledge Hub:</div>
          <div className="text-xs text-gray-600 bg-yellow-50 p-2 rounded border-l-2 border-yellow-300">
            {persona.knowledge_hub.length} characters of background info
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
        <div className="text-xs text-gray-500">
          {persona.created_at && `Created ${new Date(persona.created_at).toLocaleDateString()}`}
        </div>
        <div className="text-xs text-purple-600 font-medium group-hover:text-purple-700">
          Click to view details →
        </div>
      </div>

      {/* Hover Effect Indicator */}
      <div className="absolute inset-0 border-2 border-transparent group-hover:border-purple-200 rounded-xl transition-colors pointer-events-none"></div>
    </div>
  );
};

export default PersonaCard;
