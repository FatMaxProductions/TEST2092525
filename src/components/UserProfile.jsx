import React, { useState, useEffect } from 'react';
import { Edit, Save, X, User, Plus, Key, Users, Settings, MessageCircle, Loader2, Trash2, AlertTriangle } from 'lucide-react';
import { db } from '../lib/supabase';

const UserProfile = ({ 
  user, 
  personas, 
  environments, 
  simulations, 
  setCurrentPage,
  setPreviousPage,
  setShowApiSettings,
  setPersonas,
  setEnvironments,
  setSimulations,
  signOut,
  loadInitialData
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    full_name: user?.user_metadata?.full_name || '',
    email: user?.email || '',
    bio: user?.user_metadata?.bio || '',
    organization: user?.user_metadata?.organization || '',
    role: user?.user_metadata?.role || ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Calculate stats
  const stats = {
    totalPersonas: personas.length,
    totalEnvironments: environments.length,
    totalSimulations: simulations.length,
    joinDate: user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'
  };

  // Load user profile data on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const profile = await db.getUserProfile(user.id);
        if (profile) {
          setProfileData(prev => ({
            ...prev,
            bio: profile.bio || prev.bio,
            organization: profile.organization || prev.organization,
            role: profile.role || prev.role
          }));
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      }
    };

    if (user?.id) {
      loadProfile();
    }
  }, [user?.id]);

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      // Update auth metadata for name
      if (profileData.full_name !== user?.user_metadata?.full_name) {
        await db.updateUserMetadata({
          full_name: profileData.full_name
        });
      }

      // Update profile table for other fields
      await db.updateUserProfile(user.id, {
        bio: profileData.bio,
        organization: profileData.organization,
        role: profileData.role
      });

      setIsEditing(false);
      setSuccess('Profile updated successfully!');
      
      // Refresh user data to reflect changes
      await loadInitialData();
      
    } catch (error) {
      console.error('Error updating profile:', error);
      setError('Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setProfileData({
      full_name: user?.user_metadata?.full_name || '',
      email: user?.email || '',
      bio: user?.user_metadata?.bio || '',
      organization: user?.user_metadata?.organization || '',
      role: user?.user_metadata?.role || ''
    });
    setIsEditing(false);
    setError(null);
    setSuccess(null);
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('⚠️ WARNING: This will permanently delete your entire account and ALL your data. This cannot be undone. Type "DELETE" in the next prompt to confirm.')) {
      return;
    }

    const confirmation = window.prompt('Type "DELETE" to confirm account deletion:');
    if (confirmation !== 'DELETE') {
      alert('Account deletion cancelled.');
      return;
    }

    setIsDeleting(true);
    try {
      await db.deleteUserAccount();
      alert('Your account has been successfully deleted.');
      await signOut();
    } catch (error) {
      console.error('Error deleting account:', error);
      setError('Failed to delete account. Please try again or contact support.');
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleStatClick = (type) => {
    // Navigate to the appropriate list page
    setPreviousPage('profile');
    setCurrentPage(`${type}-list`);
  };

  const handleDeleteItem = async (type, id) => {
    if (!window.confirm(`Are you sure you want to delete this ${type}? This cannot be undone.`)) {
      return;
    }

    try {
      switch (type) {
        case 'persona':
          await db.deletePersona(id);
          setPersonas(prev => prev.filter(item => item.id !== id));
          break;
        case 'environment':
          await db.deleteEnvironment(id);
          setEnvironments(prev => prev.filter(item => item.id !== id));
          break;
        case 'simulation':
          await db.deleteSimulation(id);
          setSimulations(prev => prev.filter(item => item.id !== id));
          break;
        default:
          throw new Error(`Unknown type: ${type}`);
      }
      setSuccess(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully!`);
    } catch (error) {
      console.error(`Error deleting ${type}:`, error);
      setError(`Failed to delete ${type}. Please try again.`);
    }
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
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-20 h-20 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
              {(profileData.full_name || profileData.email).charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-800">{profileData.full_name || 'User Profile'}</h2>
              <p className="text-gray-600">{profileData.email}</p>
              {profileData.role && (
                <p className="text-sm text-gray-500">{profileData.role} {profileData.organization && `at ${profileData.organization}`}</p>
              )}
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              {isEditing ? <X className="w-4 h-4 mr-2" /> : <Edit className="w-4 h-4 mr-2" />}
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Account
            </button>
          </div>
        </div>

        {/* Profile Information */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 border-b border-gray-200 pb-2">Profile Information</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
              {isEditing ? (
                <input
                  type="text"
                  value={profileData.full_name}
                  onChange={(e) => setProfileData(prev => ({ ...prev, full_name: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">{profileData.full_name || 'Not set'}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">{profileData.email}</p>
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed here</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Organization</label>
              {isEditing ? (
                <input
                  type="text"
                  value={profileData.organization}
                  onChange={(e) => setProfileData(prev => ({ ...prev, organization: e.target.value }))}
                  placeholder="Your company or organization"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">{profileData.organization || 'Not set'}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
              {isEditing ? (
                <input
                  type="text"
                  value={profileData.role}
                  onChange={(e) => setProfileData(prev => ({ ...prev, role: e.target.value }))}
                  placeholder="Your job title or role"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">{profileData.role || 'Not set'}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bio</label>
              {isEditing ? (
                <textarea
                  value={profileData.bio}
                  onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))}
                  placeholder="Tell us about yourself..."
                  rows="4"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg min-h-[100px]">{profileData.bio || 'No bio added yet'}</p>
              )}
            </div>

            {isEditing && (
              <div className="flex space-x-4">
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  onClick={handleCancel}
                  className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Stats & Activity */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-800 border-b border-gray-200 pb-2">Account Statistics</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleStatClick('persona')}
                className="bg-purple-50 p-4 rounded-lg border border-purple-200 hover:bg-purple-100 transition-colors text-left"
              >
                <div className="flex items-center">
                  <Users className="w-8 h-8 text-purple-600 mr-3" />
                  <div>
                    <p className="text-2xl font-bold text-purple-800">{stats.totalPersonas}</p>
                    <p className="text-sm text-purple-600">Personas</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleStatClick('environment')}
                className="bg-blue-50 p-4 rounded-lg border border-blue-200 hover:bg-blue-100 transition-colors text-left"
              >
                <div className="flex items-center">
                  <Settings className="w-8 h-8 text-blue-600 mr-3" />
                  <div>
                    <p className="text-2xl font-bold text-blue-800">{stats.totalEnvironments}</p>
                    <p className="text-sm text-blue-600">Environments</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleStatClick('simulation')}
                className="bg-green-50 p-4 rounded-lg border border-green-200 hover:bg-green-100 transition-colors text-left"
              >
                <div className="flex items-center">
                  <MessageCircle className="w-8 h-8 text-green-600 mr-3" />
                  <div>
                    <p className="text-2xl font-bold text-green-800">{stats.totalSimulations}</p>
                    <p className="text-sm text-green-600">Simulations</p>
                  </div>
                </div>
              </button>

              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="flex items-center">
                  <User className="w-8 h-8 text-gray-600 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-800">Member since</p>
                    <p className="text-sm text-gray-600">{stats.joinDate}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div>
              <h4 className="text-lg font-semibold text-gray-800 mb-4">Recent Activity</h4>
              <div className="space-y-3">
                {personas.slice(0, 3).map((persona) => (
                  <div key={persona.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center flex-1">
                      <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-sm font-semibold mr-3">
                        {persona.name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">"{persona.name}"</p>
                        <p className="text-xs text-gray-500">{persona.llm}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteItem('persona', persona.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Delete persona"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                
                {environments.slice(0, 2).map((env) => (
                  <div key={env.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center flex-1">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-semibold mr-3">
                        <Settings className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">"{env.name}"</p>
                        <p className="text-xs text-gray-500">{env.interaction_mode} mode</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteItem('environment', env.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Delete environment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {personas.length === 0 && environments.length === 0 && (
                  <p className="text-gray-500 text-sm italic">No recent activity. Start creating personas and environments!</p>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div>
              <h4 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h4>
              <div className="space-y-2">
                <button
                  onClick={() => setCurrentPage('create-persona')}
                  className="w-full text-left p-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors flex items-center"
                >
                  <Plus className="w-5 h-5 text-purple-600 mr-3" />
                  <span className="text-purple-800">Create New Persona</span>
                </button>
                <button
                  onClick={() => setCurrentPage('create-environment')}
                  className="w-full text-left p-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center"
                >
                  <Plus className="w-5 h-5 text-blue-600 mr-3" />
                  <span className="text-blue-800">Create New Environment</span>
                </button>
                <button
                  onClick={() => setShowApiSettings(true)}
                  className="w-full text-left p-3 bg-green-50 hover:bg-green-100 rounded-lg transition-colors flex items-center"
                >
                  <Key className="w-5 h-5 text-green-600 mr-3" />
                  <span className="text-green-800">Configure API Keys</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex items-center mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600 mr-3" />
              <h3 className="text-xl font-bold text-gray-800">Delete Account</h3>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700 mb-4">
                ⚠️ <strong>WARNING:</strong> This action cannot be undone. Deleting your account will permanently remove:
              </p>
              <ul className="list-disc list-inside text-sm text-gray-600 space-y-1 mb-4">
                <li>All your personas ({stats.totalPersonas})</li>
                <li>All your environments ({stats.totalEnvironments})</li>
                <li>All your simulations ({stats.totalSimulations})</li>
                <li>Your profile and account data</li>
                <li>Your API key configurations</li>
              </ul>
              <p className="text-red-700 font-medium">
                This will completely remove your account from Project Loom.
              </p>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="flex-1 bg-red-600 text-white py-3 px-4 rounded-lg hover:bg-red-700 disabled:bg-gray-400 transition-colors flex items-center justify-center"
              >
                {isDeleting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4 mr-2" />
                )}
                {isDeleting ? 'Deleting Account...' : 'Yes, Delete My Account'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="flex-1 bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 disabled:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfile;
