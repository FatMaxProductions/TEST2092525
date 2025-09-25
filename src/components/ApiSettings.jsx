import React, { useState } from 'react';
import { Key, Loader2 } from 'lucide-react';
import { db } from '../lib/supabase';

const ApiSettings = ({ apiKeys, setApiKeys, setShowApiSettings }) => {
  const [localApiKeys, setLocalApiKeys] = useState({ openai: '', claude: '' });
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveApiKeys = async () => {
    setIsSaving(true);
    try {
      if (localApiKeys.openai && localApiKeys.openai !== '••••••••') {
        await db.saveApiKey('openai', localApiKeys.openai);
      }
      
      if (localApiKeys.claude && localApiKeys.claude !== '••••••••') {
        await db.saveApiKey('claude', localApiKeys.claude);
      }

      alert('API keys saved securely!');
      setShowApiSettings(false);
      
      setApiKeys({
        openai: localApiKeys.openai ? '••••••••' : '',
        claude: localApiKeys.claude ? '••••••••' : ''
      });
      
    } catch (error) {
      console.error('Error saving API keys:', error);
      alert('Failed to save API keys. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
        <div className="flex items-center mb-6">
          <Key className="w-8 h-8 text-blue-600 mr-3" />
          <h2 className="text-3xl font-bold text-gray-800">API Settings</h2>
        </div>
        
        <div className="space-y-6">
          <div className="p-4 bg-yellow-50 rounded-lg">
            <h4 className="font-medium text-yellow-900 mb-2">🔑 Required for Real AI</h4>
            <p className="text-sm text-yellow-800">
              Add your API keys to enable real AI conversations. Without these, personas will use simulated responses.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              OpenAI API Key
            </label>
            <input
              type="password"
              value={localApiKeys.openai}
              onChange={(e) => setLocalApiKeys(prev => ({ ...prev, openai: e.target.value }))}
              placeholder={apiKeys.openai || "sk-..."}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Get your key from: <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">platform.openai.com/api-keys</a>
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Claude API Key
            </label>
            <input
              type="password"
              value={localApiKeys.claude}
              onChange={(e) => setLocalApiKeys(prev => ({ ...prev, claude: e.target.value }))}
              placeholder={apiKeys.claude || "sk-ant-..."}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Get your key from: <a href="https://console.anthropic.com/account/keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">console.anthropic.com/account/keys</a>
            </p>
          </div>

          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">💰 Cost Information</h4>
            <div className="text-sm text-blue-800 space-y-1">
              <p><strong>OpenAI GPT-4:</strong> ~$0.01-0.05 per conversation turn</p>
              <p><strong>Claude:</strong> ~$0.01-0.03 per conversation turn</p>
              <p><strong>Tip:</strong> Start with $5-10 in API credits for testing</p>
            </div>
          </div>

          <div className="flex space-x-4">
            <button
              onClick={handleSaveApiKeys}
              disabled={isSaving}
              className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors font-semibold flex items-center justify-center"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save API Keys'
              )}
            </button>
            <button
              onClick={() => setShowApiSettings(false)}
              className="flex-1 bg-gray-600 text-white py-3 px-6 rounded-lg hover:bg-gray-700 transition-colors font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiSettings;