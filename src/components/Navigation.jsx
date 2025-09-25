import React from 'react';
import { Key, LogOut, User } from 'lucide-react';

const Navigation = ({
  user,
  currentPage,
  setCurrentPage,
  setShowApiSettings,
  showApiSettings,
  signOut
}) => {
  return (
    <nav className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold">🔍 Project Loom</h1>
          <span className="text-purple-200 text-sm">AI Simulation Platform</span>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex space-x-4">
            <button
              onClick={() => setCurrentPage('dashboard')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'dashboard' ? 'bg-white text-purple-600' : 'hover:bg-purple-700'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setCurrentPage('create-persona')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'create-persona' ? 'bg-white text-purple-600' : 'hover:bg-purple-700'
              }`}
            >
              Create Persona
            </button>
            <button
              onClick={() => setCurrentPage('create-environment')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'create-environment' ? 'bg-white text-purple-600' : 'hover:bg-purple-700'
              }`}
            >
              Create Environment
            </button>
            <button
              onClick={() => setCurrentPage('simulation')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'simulation' ? 'bg-white text-purple-600' : 'hover:bg-purple-700'
              }`}
            >
              Simulation
            </button>
            <button
              onClick={() => setShowApiSettings(true)}
              className={`px-4 py-2 rounded-lg transition-colors flex items-center ${
                showApiSettings ? 'bg-white text-purple-600' : 'hover:bg-purple-700'
              }`}
            >
              <Key className="w-4 h-4 mr-2" />
              API Keys
            </button>
          </div>
          
          <div className="flex items-center space-x-3 border-l border-purple-400 pl-4">
            <button
              onClick={() => setCurrentPage('profile')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                currentPage === 'profile' ? 'bg-white text-purple-600' : 'hover:bg-purple-700'
              }`}
            >
              <User className="w-5 h-5" />
              <span className="text-sm">{user?.user_metadata?.full_name || user?.email}</span>
            </button>
            <button
              onClick={signOut}
              className="px-3 py-1 bg-red-600 hover:bg-red-700 rounded-lg transition-colors text-sm flex items-center"
            >
              <LogOut className="w-4 h-4 mr-1" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;