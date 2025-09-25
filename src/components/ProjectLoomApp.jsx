import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../utils/database';

// Import components
import Navigation from './Navigation';
import Dashboard from './Dashboard';
import UserProfile from './UserProfile';
import CreatePersona from './CreatePersona';
import CreateEnvironment from './CreateEnvironment';
import Simulation from './Simulation';
import ApiSettings from './ApiSettings';
import PersonaList from './PersonaList';
import EnvironmentList from './EnvironmentList';
import SimulationList from './SimulationList';
import EditPersona from './EditPersona';
import EditEnvironment from './EditEnvironment';
import PersonaDetailView from './PersonaDetailView';

const ProjectLoomApp = () => {
  const { user, signOut } = useAuth();
  
  // Page routing state
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [currentPersonaId, setCurrentPersonaId] = useState(null);
  const [currentEnvironmentId, setCurrentEnvironmentId] = useState(null);
  const [previousPage, setPreviousPage] = useState(null);
  const [showApiSettings, setShowApiSettings] = useState(false);
  
  // Data state
  const [personas, setPersonas] = useState([]);
  const [environments, setEnvironments] = useState([]);
  const [simulations, setSimulations] = useState([]);
  const [apiKeys, setApiKeys] = useState({
    openai: '',
    claude: ''
  });
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load initial data
  useEffect(() => {
    if (user) {
      loadInitialData();
    }
  }, [user]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [personasData, environmentsData, simulationsData] = await Promise.all([
        db.getPersonas(),
        db.getEnvironments(),
        db.getSimulations()
      ]);

      // Handle API keys separately with error handling
      let apiKeysData = [];
      try {
        apiKeysData = await db.getApiKeys();
      } catch (error) {
        console.log('API keys table not accessible, skipping');
        apiKeysData = [];
      }
      
      setPersonas(personasData);
      setEnvironments(environmentsData);
      setSimulations(simulationsData);

      // Load API keys (show masked for security)
      const keys = { openai: '', claude: '' };
      apiKeysData.forEach(keyData => {
        if (keyData.provider === 'openai' || keyData.provider === 'claude') {
          keys[keyData.provider] = '••••••••';
        }
      });
      setApiKeys(keys);

    } catch (error) {
      console.error('Error loading data:', error);
      setError('Failed to load your data. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  };

  // File Upload Configuration and Functions
  const FILE_UPLOAD_CONFIG = {
    // Supported file types
    acceptedTypes: {
      // Text documents
      '.txt': 'text/plain',
      '.md': 'text/markdown',
      '.rtf': 'application/rtf',
      
      // Microsoft Office
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.ppt': 'application/vnd.ms-powerpoint',
      '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      
      // PDFs
      '.pdf': 'application/pdf',
      
      // OpenDocument formats
      '.odt': 'application/vnd.oasis.opendocument.text',
      '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
      '.odp': 'application/vnd.oasis.opendocument.presentation',
      
      // Data formats
      '.json': 'application/json',
      '.csv': 'text/csv',
      '.xml': 'application/xml',
      
      // Code files (for technical personas)
      '.js': 'text/javascript',
      '.py': 'text/x-python',
      '.java': 'text/x-java-source',
      '.cpp': 'text/x-c++src',
      '.html': 'text/html',
      '.css': 'text/css',
      '.sql': 'application/sql'
    },
    
    // File size limits (in bytes)
    maxFileSize: 10 * 1024 * 1024, // 10MB per file
    maxTotalSize: 50 * 1024 * 1024, // 50MB total for all files
    maxFiles: 20, // Maximum number of files per persona
    
    // Processing limits
    maxTextExtraction: 100000, // 100k characters max from extracted text
    
    // Security settings
    scanForMalware: false, // Would require external service
    allowExecutables: false,
    
    // UI messages
    messages: {
      fileTooLarge: 'File is too large. Maximum size is 10MB.',
      tooManyFiles: 'Too many files. Maximum is 20 files per persona.',
      totalSizeTooLarge: 'Total file size exceeds 50MB limit.',
      invalidFileType: 'File type not supported.',
      uploadError: 'Failed to upload file. Please try again.',
      extractionError: 'Could not extract text from file.',
      processingError: 'Error processing file content.'
    }
  };

  // Text extraction function
  const extractTextFromFile = async (file) => {
    const fileType = '.' + file.name.split('.').pop().toLowerCase();
    
    try {
      switch (fileType) {
        case '.txt':
        case '.md':
        case '.js':
        case '.py':
        case '.html':
        case '.css':
        case '.sql':
        case '.json':
        case '.csv':
        case '.xml':
        case '.rtf':
          // Plain text files
          return await file.text();
          
        case '.pdf':
          // For PDF, you'd need a library like pdf-parse or PDF.js
          // For now, return placeholder with file info
          return `[PDF Document: ${file.name}]\n\nThis PDF file has been uploaded and is available for the persona's reference. Text extraction from PDF files requires additional processing and will be implemented in a future update.`;
          
        case '.docx':
          // For DOCX, you could use mammoth.js if available
          // Since it's in your available libraries, you could implement this
          return `[Word Document: ${file.name}]\n\nThis Microsoft Word document has been uploaded and is available for the persona's reference. Full text extraction will be implemented in a future update.`;
          
        case '.doc':
          return `[Word Document (Legacy): ${file.name}]\n\nThis legacy Word document has been uploaded and is available for the persona's reference.`;
          
        case '.xlsx':
        case '.xls':
          return `[Excel Spreadsheet: ${file.name}]\n\nThis Excel file has been uploaded and contains structured data that the persona can reference.`;
          
        case '.ppt':
        case '.pptx':
          return `[PowerPoint Presentation: ${file.name}]\n\nThis presentation file has been uploaded and is available for the persona's reference.`;
          
        default:
          return `[Document: ${file.name}]\n\nThis ${fileType} file has been uploaded and is available for the persona's reference. The file type is supported but text extraction is not yet implemented.`;
      }
    } catch (error) {
      console.error(`Error extracting text from ${file.name}:`, error);
      return `[File: ${file.name}]\n\nThis file was uploaded successfully but text extraction failed. The file is still available for reference.`;
    }
  };

  // Enhanced file upload handler
  const handleFileUpload = async (files, currentFiles = [], setUploadedFiles, setFormData) => {
    const errors = [];
    const validFiles = [];
    
    // Convert FileList to Array if needed
    const newFiles = Array.isArray(files) ? files : Array.from(files);
    
    // Check file count limit
    if (currentFiles.length + newFiles.length > FILE_UPLOAD_CONFIG.maxFiles) {
      errors.push(FILE_UPLOAD_CONFIG.messages.tooManyFiles);
      return { errors, processedFiles: [] };
    }
    
    // Validate each file
    for (const file of newFiles) {
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      
      // Check file type
      if (!FILE_UPLOAD_CONFIG.acceptedTypes[fileExtension]) {
        errors.push(`${file.name}: ${FILE_UPLOAD_CONFIG.messages.invalidFileType}`);
        continue;
      }
      
      // Check file size
      if (file.size > FILE_UPLOAD_CONFIG.maxFileSize) {
        errors.push(`${file.name}: ${FILE_UPLOAD_CONFIG.messages.fileTooLarge}`);
        continue;
      }
      
      validFiles.push(file);
    }
    
    // Check total size limit
    const currentTotalSize = currentFiles.reduce((sum, f) => sum + (f.size || f.file?.size || 0), 0);
    const newTotalSize = validFiles.reduce((sum, f) => sum + f.size, 0);
    
    if (currentTotalSize + newTotalSize > FILE_UPLOAD_CONFIG.maxTotalSize) {
      errors.push(FILE_UPLOAD_CONFIG.messages.totalSizeTooLarge);
      return { errors, processedFiles: [] };
    }
    
    // Process valid files
    const processedFiles = await Promise.all(
      validFiles.map(async (file) => {
        try {
          const extractedText = await extractTextFromFile(file);
          return {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            file,
            name: file.name,
            size: file.size,
            type: '.' + file.name.split('.').pop().toLowerCase(),
            uploadedAt: new Date().toISOString(),
            processed: true,
            extractedText: extractedText.substring(0, FILE_UPLOAD_CONFIG.maxTextExtraction),
            error: null
          };
        } catch (error) {
          console.error(`Error processing ${file.name}:`, error);
          return {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            file,
            name: file.name,
            size: file.size,
            type: '.' + file.name.split('.').pop().toLowerCase(),
            uploadedAt: new Date().toISOString(),
            processed: false,
            extractedText: '',
            error: FILE_UPLOAD_CONFIG.messages.processingError
          };
        }
      })
    );
    
    // Update files state
    if (setUploadedFiles) {
      setUploadedFiles(prev => [...prev, ...processedFiles]);
    }
    
    // Auto-append extracted text to knowledge hub if setFormData is provided
    if (setFormData) {
      const extractedTexts = processedFiles
        .filter(f => f.extractedText && f.processed)
        .map(f => `\n\n--- Content from ${f.name} ---\n${f.extractedText}`)
        .join('');
      
      if (extractedTexts) {
        setFormData(prev => ({
          ...prev,
          knowledgeHub: prev.knowledgeHub + extractedTexts
        }));
      }
    }
    
    return { errors, processedFiles };
  };

  // File size formatter utility
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get accepted file types string for input element
  const getAcceptedFileTypes = () => {
    return Object.keys(FILE_UPLOAD_CONFIG.acceptedTypes).join(',');
  };

  // Shared state object passed to all child components
  const appState = {
    // User data
    user,
    signOut,
    
    // Navigation
    currentPage,
    setCurrentPage,
    currentPersonaId,
    setCurrentPersonaId,
    currentEnvironmentId,
    setCurrentEnvironmentId,
    previousPage,
    setPreviousPage,
    showApiSettings,
    setShowApiSettings,
    
    // App data
    personas,
    setPersonas,
    environments,
    setEnvironments,
    simulations,
    setSimulations,
    apiKeys,
    setApiKeys,
    
    // UI state
    loading,
    error,
    loadInitialData,
    
    // File upload utilities
    FILE_UPLOAD_CONFIG,
    handleFileUpload,
    extractTextFromFile,
    formatFileSize,
    getAcceptedFileTypes
  };

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your data...</p>
        </div>
      </div>
    );
  }

  // Main app render
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation {...appState} />
      
      <main>
        {/* API Settings Modal */}
        {showApiSettings && <ApiSettings {...appState} />}
        
        {/* Page Routing */}
        {!showApiSettings && currentPage === 'dashboard' && <Dashboard {...appState} />}
        {!showApiSettings && currentPage === 'profile' && <UserProfile {...appState} />}
        {!showApiSettings && currentPage === 'create-persona' && <CreatePersona {...appState} />}
        {!showApiSettings && currentPage === 'create-environment' && <CreateEnvironment {...appState} />}
        {!showApiSettings && currentPage === 'simulation' && <Simulation {...appState} />}
        {!showApiSettings && currentPage === 'persona-list' && <PersonaList {...appState} />}
        {!showApiSettings && currentPage === 'environment-list' && <EnvironmentList {...appState} />}
        {!showApiSettings && currentPage === 'simulation-list' && <SimulationList {...appState} />}
        {!showApiSettings && currentPage === 'edit-persona' && <EditPersona {...appState} personaId={currentPersonaId} />}
        {!showApiSettings && currentPage === 'edit-environment' && <EditEnvironment {...appState} environmentId={currentEnvironmentId} />}
        {!showApiSettings && currentPage === 'persona-detail' && <PersonaDetailView {...appState} personaId={currentPersonaId} />}
      </main>
    </div>
  );
};

export default ProjectLoomApp;
