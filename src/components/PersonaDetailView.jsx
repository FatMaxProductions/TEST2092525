import React, { useState, useEffect, useCallback } from 'react';
import { 
  ArrowLeft, 
  Download, 
  Eye, 
  FileText, 
  User, 
  Brain, 
  MessageSquare, 
  Upload,
  Edit,
  Copy
} from 'lucide-react';
import { db } from '../lib/supabase';

const PersonaDetailView = ({ 
  personaId, 
  setCurrentPage, 
  setCurrentPersonaId,
  formatFileSize
}) => {
  const [persona, setPersona] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showFileViewer, setShowFileViewer] = useState(false);

  const loadPersonaDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const personaData = await db.getPersonaById(personaId);
      if (!personaData) {
        setError('Persona not found');
        return;
      }
      
      setPersona(personaData);
    } catch (err) {
      console.error('Error loading persona details:', err);
      setError('Failed to load persona details');
    } finally {
      setLoading(false);
    }
  }, [personaId]);

  useEffect(() => {
    loadPersonaDetails();
  }, [loadPersonaDetails]);

  const handleEditPersona = () => {
    setCurrentPersonaId(personaId);
    setCurrentPage('edit-persona');
  };

  const handleFileDownload = async (file) => {
    try {
      let content = '';
      let filename = file.name;
      let mimeType = 'text/plain';

      if (file.extractedText) {
        content = `File: ${file.name}\nUploaded: ${new Date(file.uploadedAt).toLocaleString()}\nType: ${file.type}\n\n--- Extracted Content ---\n\n${file.extractedText}`;
      } else {
        content = `File: ${file.name}\nUploaded: ${new Date(file.uploadedAt).toLocaleString()}\nType: ${file.type}\n\nThis file was uploaded but text extraction is not available.`;
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}-extracted.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading file:', err);
      alert('Failed to download file');
    }
  };

  const handleFileView = (file) => {
    setSelectedFile(file);
    setShowFileViewer(true);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('Copied to clipboard!');
    }).catch(() => {
      alert('Failed to copy to clipboard');
    });
  };

  const FileViewer = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h3 className="text-xl font-semibold">{selectedFile?.name}</h3>
            <p className="text-sm text-gray-600">
              {selectedFile?.type} • {formatFileSize ? formatFileSize(selectedFile?.size) : `${Math.round(selectedFile?.size / 1024)}KB`} • 
              Uploaded {new Date(selectedFile?.uploadedAt).toLocaleDateString()}
            </p>
          </div>
          <button
            onClick={() => setShowFileViewer(false)}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6">
          {selectedFile?.extractedText ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Extracted Content:</h4>
                <div className="space-x-2">
                  <button
                    onClick={() => copyToClipboard(selectedFile.extractedText)}
                    className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                  >
                    <Copy className="w-4 h-4 inline mr-1" />
                    Copy Text
                  </button>
                  <button
                    onClick={() => handleFileDownload(selectedFile)}
                    className="text-sm bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                  >
                    <Download className="w-4 h-4 inline mr-1" />
                    Download
                  </button>
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 border">
                <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono">
                  {selectedFile.extractedText}
                </pre>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-700 mb-2">No Preview Available</h4>
              <p className="text-gray-600 mb-4">
                Text extraction is not available for this file type, but you can still download the metadata.
              </p>
              <button
                onClick={() => handleFileDownload(selectedFile)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                <Download className="w-4 h-4 inline mr-2" />
                Download Info
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/3 mb-6"></div>
            <div className="space-y-4">
              <div className="h-4 bg-gray-300 rounded w-full"></div>
              <div className="h-4 bg-gray-300 rounded w-3/4"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 text-center">
          <div className="text-red-600 mb-4">
            <MessageSquare className="w-16 h-16 mx-auto mb-4" />
            <h2 className="text-xl font-semibold">Error Loading Persona</h2>
            <p className="mt-2">{error}</p>
          </div>
          <button
            onClick={() => setCurrentPage('dashboard')}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700"
          >
            <ArrowLeft className="w-4 h-4 inline mr-2" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!persona) {
    return null;
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => setCurrentPage('dashboard')}
          className="flex items-center text-gray-600 hover:text-gray-800"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>
        
        <div className="flex space-x-3">
          <button
            onClick={handleEditPersona}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit Persona
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold mr-4">
                {persona.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800">{persona.name}</h1>
                <div className="flex items-center mt-2">
                  <span className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full mr-2">
                    {persona.llm}
                  </span>
                  <span className="text-sm text-gray-500">
                    Created {new Date(persona.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Role/Function */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <User className="w-6 h-6 text-purple-600 mr-3" />
              <h2 className="text-xl font-semibold">Role & Function</h2>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 border-l-4 border-purple-500">
              <p className="text-gray-800 leading-relaxed">{persona.role}</p>
            </div>
          </div>

          {/* Traits */}
          {persona.traits && persona.traits.length > 0 && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center mb-4">
                <Brain className="w-6 h-6 text-green-600 mr-3" />
                <h2 className="text-xl font-semibold">Personality Traits</h2>
              </div>
              <div className="space-y-4">
                {Object.entries(
                  persona.traits.reduce((acc, trait) => {
                    if (!acc[trait.category]) acc[trait.category] = [];
                    acc[trait.category].push(trait);
                    return acc;
                  }, {})
                ).map(([category, traits]) => (
                  <div key={category}>
                    <h3 className="font-medium text-gray-700 mb-2">{category}</h3>
                    <div className="flex flex-wrap gap-2">
                      {traits.map((trait, index) => (
                        <span
                          key={index}
                          className={`px-3 py-1 rounded-full text-sm ${
                            trait.intensity === 'Strong'
                              ? 'bg-red-100 text-red-700 border-2 border-red-200'
                              : trait.intensity === 'Weak'
                              ? 'bg-gray-100 text-gray-600 border border-gray-300'
                              : 'bg-blue-100 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {trait.name} ({trait.intensity})
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Knowledge Hub */}
          {persona.knowledge_hub && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <MessageSquare className="w-6 h-6 text-orange-600 mr-3" />
                  <h2 className="text-xl font-semibold">Knowledge Hub</h2>
                </div>
                <button
                  onClick={() => copyToClipboard(persona.knowledge_hub)}
                  className="text-sm bg-gray-600 text-white px-3 py-1 rounded hover:bg-gray-700"
                >
                  <Copy className="w-4 h-4 inline mr-1" />
                  Copy
                </button>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 border">
                <pre className="whitespace-pre-wrap text-sm text-gray-800 leading-relaxed">
                  {persona.knowledge_hub}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4">Quick Stats</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Traits:</span>
                <span className="font-medium">{persona.traits ? persona.traits.length : 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Files:</span>
                <span className="font-medium">{persona.files ? persona.files.length : 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Knowledge Hub:</span>
                <span className="font-medium">{persona.knowledge_hub ? `${persona.knowledge_hub.length} chars` : '0 chars'}</span>
              </div>
            </div>
          </div>

          {/* Uploaded Files */}
          {persona.files && persona.files.length > 0 && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center mb-4">
                <Upload className="w-6 h-6 text-blue-600 mr-3" />
                <h2 className="text-lg font-semibold">Uploaded Files ({persona.files.length})</h2>
              </div>
              <div className="space-y-3">
                {persona.files.map((file, index) => (
                  <div key={file.id || index} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-800 truncate">
                          {file.name}
                        </h4>
                        <p className="text-xs text-gray-500">
                          {file.type} • {formatFileSize ? formatFileSize(file.size) : `${Math.round(file.size / 1024)}KB`}
                        </p>
                        {file.uploadedAt && (
                          <p className="text-xs text-gray-400">
                            {new Date(file.uploadedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-1 ml-2">
                        {file.extractedText && (
                          <button
                            onClick={() => handleFileView(file)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                            title="View content"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleFileDownload(file)}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="Download"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    {file.processed !== undefined && (
                      <div className="flex items-center">
                        {file.processed ? (
                          <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">
                            ✓ Processed
                          </span>
                        ) : file.error ? (
                          <span className="text-xs text-red-600 bg-red-100 px-2 py-1 rounded">
                            ✗ {file.error}
                          </span>
                        ) : (
                          <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded">
                            ⋯ Processing
                          </span>
                        )}
                      </div>
                    )}

                    {file.extractedText && (
                      <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                        <p className="text-gray-600 line-clamp-3">
                          {file.extractedText.substring(0, 120)}...
                        </p>
                      </div>
                    )}
                  </div>
                ))}
                
                {/* Total file size */}
                <div className="text-xs text-gray-500 pt-2 border-t">
                  Total size: {formatFileSize ? 
                    formatFileSize(persona.files.reduce((sum, f) => sum + (f.size || 0), 0)) :
                    `${Math.round(persona.files.reduce((sum, f) => sum + (f.size || 0), 0) / 1024)}KB`
                  }
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* File Viewer Modal */}
      {showFileViewer && selectedFile && <FileViewer />}
    </div>
  );
};

export default PersonaDetailView;
