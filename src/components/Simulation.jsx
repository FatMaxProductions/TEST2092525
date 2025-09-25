import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Send, Download, Loader2, ArrowLeft, MessageCircle, Settings, Save, FolderOpen, Square } from 'lucide-react';

const Simulation = ({ environments, personas, apiKeys, simulations = [], setSimulations, setCurrentPage }) => {
  // Environment selection state
  const [selectedEnvironment, setSelectedEnvironment] = useState(null);
  const [showEnvironmentSelector, setShowEnvironmentSelector] = useState(true);
  
  // Simulation state
  const [chatHistory, setChatHistory] = useState([]);
  const [isSimulationRunning, setIsSimulationRunning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // New pause/resume state
  const [isPaused, setIsPaused] = useState(false);
  const [pausedState, setPausedState] = useState(null);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(false); // Disabled by default since no database
  const [currentRound, setCurrentRound] = useState(0);
  const [currentPersonaIndex, setCurrentPersonaIndex] = useState(0);
  
  // Save/Load state
  const [savedSimulations, setSavedSimulations] = useState([]);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [simulationName, setSimulationName] = useState('');
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  
  // User interaction state
  const [userMessage, setUserMessage] = useState('');
  const [selectedPersonaForManual, setSelectedPersonaForManual] = useState(null);
  
  // UI state
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Control state for auto-loop
  const simulationControlRef = useRef({ shouldStop: false, shouldPause: false });
  
  const chatRef = useRef(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [chatHistory]);

  // Load saved simulations from props
  useEffect(() => {
    if (simulations && Array.isArray(simulations)) {
      setSavedSimulations(simulations);
    }
  }, [simulations]);

  // AI Integration Functions
  const callOpenAI = async (messages, persona) => {
    if (!apiKeys.openai || apiKeys.openai === '••••••••') {
      throw new Error('OpenAI API key not configured');
    }

    const systemPrompt = buildSystemPrompt(persona);
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKeys.openai}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.slice(-10).map(msg => ({ // Last 10 messages for context
            role: msg.type === 'user' ? 'user' : 'assistant',
            content: `${msg.persona ? `${msg.persona}: ` : ''}${msg.content}`
          }))
        ],
        max_tokens: selectedEnvironment.word_limit || 200,
        temperature: 0.8
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API Error: ${error.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  };

  const callClaude = async (messages, persona) => {
    if (!apiKeys.claude || apiKeys.claude === '••••••••') {
      throw new Error('Claude API key not configured');
    }

    const systemPrompt = buildSystemPrompt(persona);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKeys.claude,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: selectedEnvironment.word_limit || 200,
        system: systemPrompt,
        messages: messages.slice(-10).map(msg => ({ // Last 10 messages for context
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: `${msg.persona ? `${msg.persona}: ` : ''}${msg.content}`
        }))
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Claude API Error: ${error.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.content[0].text;
  };

  const buildSystemPrompt = (persona) => {
    let prompt = `You are ${persona.name}, ${persona.role}\n\n`;
    
    if (persona.traits && persona.traits.length > 0) {
      prompt += "Your personality traits:\n";
      persona.traits.forEach(trait => {
        const intensityDesc = {
          'Weak': 'slightly',
          'Neutral': 'moderately', 
          'Strong': 'very'
        };
        prompt += `- ${intensityDesc[trait.intensity] || 'moderately'} ${trait.name.toLowerCase()}\n`;
      });
      prompt += "\n";
    }

    if (persona.knowledge_hub || persona.knowledgeHub) {
      prompt += `Background and Knowledge:\n${persona.knowledge_hub || persona.knowledgeHub}\n\n`;
    }

    prompt += `IMPORTANT: Stay in character as ${persona.name}. Respond naturally as this persona would in a conversation. Keep responses under ${selectedEnvironment.word_limit || 200} words.`;

    return prompt;
  };

  const getSimulatedResponse = (persona) => {
    const responses = [
      `As ${persona.name}, I think we need to approach this systematically. Based on my experience as ${persona.role}, I'd suggest we consider all stakeholders involved.`,
      
      `From my perspective as ${persona.role}, I'd like to challenge some assumptions here. We might be looking at this too narrowly.`,
      
      `I appreciate the different viewpoints. Let me share what I'm seeing from my analytical standpoint and propose a path forward.`,
      
      `This reminds me of a similar situation I've encountered. The key insight was balancing competing priorities rather than choosing sides.`,
      
      `I'm curious about the underlying motivations. If we dig deeper into the 'why', we might find more creative approaches.`
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const callAI = async (persona, conversationHistory) => {
    try {
      let response;
      
      if (persona.llm === 'ChatGPT (OpenAI)' && apiKeys.openai && apiKeys.openai !== '' && apiKeys.openai !== '••••••••') {
        response = await callOpenAI(conversationHistory, persona);
      } else if (persona.llm === 'Claude (Anthropic)' && apiKeys.claude && apiKeys.claude !== '' && apiKeys.claude !== '••••••••') {
        response = await callClaude(conversationHistory, persona);
      } else {
        // Fallback to simulated response
        response = getSimulatedResponse(persona);
      }

      return response;
    } catch (error) {
      console.error(`AI API Error for ${persona.name}:`, error);
      // Fallback to simulated response on error
      return `[${persona.name} - Simulated]: ${getSimulatedResponse(persona)}`;
    }
  };

  // In-memory save function (replaces database save)
  const saveSimulationInMemory = (simulationData) => {
    const newSimulation = {
      id: Date.now(),
      ...simulationData,
      messages: [...chatHistory]
    };
    
    // Add to parent simulations list
    if (setSimulations) {
      setSimulations(prev => [newSimulation, ...prev]);
    }
    
    // Add to local saved simulations
    setSavedSimulations(prev => [newSimulation, ...prev]);
    
    return newSimulation;
  };

  // Pause simulation function
  const pauseSimulation = () => {
    console.log('⏸️ Pausing simulation...');
    simulationControlRef.current.shouldPause = true;
    setIsPaused(true);
    
    // Save the current state for resume
    const currentState = {
      environment: selectedEnvironment,
      chatHistory: chatHistory,
      currentRound: currentRound,
      currentPersonaIndex: currentPersonaIndex,
      timestamp: new Date().toISOString()
    };
    
    setPausedState(currentState);
    setSuccess('Simulation paused');
    setTimeout(() => setSuccess(null), 3000);
  };

  // Resume simulation function
  const resumeSimulation = () => {
    console.log('▶️ Resuming simulation...');
    simulationControlRef.current.shouldPause = false;
    simulationControlRef.current.shouldStop = false;
    setIsPaused(false);
    setIsSimulationRunning(true);
    
    // Continue the auto-loop
    if (selectedEnvironment.interaction_mode === 'auto-loop') {
      continueAutoLoop();
    }
    
    setSuccess('Simulation resumed');
    setTimeout(() => setSuccess(null), 3000);
  };

  // Save simulation function
  const saveSimulation = () => {
    if (!simulationName.trim()) {
      setError('Please enter a name for your simulation');
      setTimeout(() => setError(null), 3000);
      return;
    }

    try {
      const simulationData = {
        name: simulationName.trim(),
        environment_id: selectedEnvironment.id,
        environment_name: selectedEnvironment.name,
        participants: selectedEnvironment.participants,
        status: 'saved',
        message_count: chatHistory.length,
        created_at: new Date().toISOString()
      };

      console.log('💾 Saving simulation:', simulationData.name);
      saveSimulationInMemory(simulationData);
      
      setShowSaveDialog(false);
      setSimulationName('');
      setSuccess(`Simulation "${simulationData.name}" saved successfully!`);
      setTimeout(() => setSuccess(null), 3000);
      
    } catch (error) {
      console.error('Error saving simulation:', error);
      setError('Failed to save simulation. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  // Load simulation function
  const loadSimulation = (simulation) => {
    try {
      console.log('📂 Loading simulation:', simulation.name);
      
      // Reconstruct the environment from saved data
      const reconstructedEnvironment = {
        id: simulation.environment_id,
        name: simulation.environment_name,
        participants: simulation.participants,
        interaction_mode: 'manual', // Default to manual for loaded simulations
        word_limit: 200,
        human_moderator: true
      };

      // Set up the simulation
      setSelectedEnvironment(reconstructedEnvironment);
      setShowEnvironmentSelector(false);
      setChatHistory(simulation.messages || []);
      setShowLoadDialog(false);
      
      setSuccess(`Simulation "${simulation.name}" loaded successfully!`);
      setTimeout(() => setSuccess(null), 3000);
      
    } catch (error) {
      console.error('Error loading simulation:', error);
      setError('Failed to load simulation. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  // Delete simulation function
  const deleteSimulation = (simulationId, simulationName) => {
    if (!window.confirm(`Are you sure you want to delete "${simulationName}"? This cannot be undone.`)) {
      return;
    }

    try {
      if (setSimulations) {
        setSimulations(prev => prev.filter(sim => sim.id !== simulationId));
      }
      setSavedSimulations(prev => prev.filter(sim => sim.id !== simulationId));
      setSuccess('Simulation deleted successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error) {
      console.error('Error deleting simulation:', error);
      setError('Failed to delete simulation. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  // Simulation Control Functions
  const startSimulation = (environment) => {
    try {
      setSelectedEnvironment(environment);
      setShowEnvironmentSelector(false);
      setChatHistory([]);
      setError(null);
      setCurrentRound(0);
      setCurrentPersonaIndex(0);
      setIsPaused(false);
      setPausedState(null);
      simulationControlRef.current = { shouldStop: false, shouldPause: false };
      
      // Add starting prompt if exists
      if (environment.starting_prompt) {
        const systemMessage = {
          id: Date.now(),
          type: 'system',
          content: environment.starting_prompt,
          timestamp: new Date().toLocaleTimeString()
        };
        setChatHistory([systemMessage]);
      }
      
      setSuccess('Simulation started successfully!');
      setTimeout(() => setSuccess(null), 3000);
      
    } catch (error) {
      console.error('Error starting simulation:', error);
      setError('Failed to start simulation. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  const addMessageToHistory = (message) => {
    setChatHistory(prev => [...prev, message]);
  };

  const simulatePersonaResponse = async (persona) => {
    if (isProcessing) {
      console.log('Already processing, skipping...');
      return;
    }
    
    console.log(`Generating response for ${persona.name}`);
    setIsProcessing(true);
    setSelectedPersonaForManual(persona);
    
    try {
      const response = await callAI(persona, chatHistory);
      
      const newMessage = {
        id: Date.now() + Math.random(), // Ensure unique IDs
        type: 'ai',
        persona: persona.name,
        content: response,
        timestamp: new Date().toLocaleTimeString(),
        llm: persona.llm,
        isRealAI: (persona.llm === 'ChatGPT (OpenAI)' && apiKeys.openai && apiKeys.openai !== '••••••••') ||
                  (persona.llm === 'Claude (Anthropic)' && apiKeys.claude && apiKeys.claude !== '••••••••')
      };
      
      console.log(`Adding message from ${persona.name}: ${response.substring(0, 50)}...`);
      addMessageToHistory(newMessage);
      
    } catch (error) {
      console.error(`Error generating response for ${persona.name}:`, error);
      const errorMessage = {
        id: Date.now() + Math.random(),
        type: 'error',
        persona: persona.name,
        content: `Error generating response: ${error.message}`,
        timestamp: new Date().toLocaleTimeString()
      };
      addMessageToHistory(errorMessage);
    } finally {
      setIsProcessing(false);
      setSelectedPersonaForManual(null);
      console.log(`Finished processing ${persona.name}`);
    }
  };

  // Enhanced auto-loop that supports pause/resume
  const handleAutoLoop = async (resumeFrom = null) => {
    if (!selectedEnvironment || isProcessing || !selectedEnvironment.participants || selectedEnvironment.participants.length === 0) {
      console.log('❌ Cannot start auto-loop: missing environment or participants');
      return;
    }
    
    console.log('🚀 Starting auto-loop with participants:', selectedEnvironment.participants.map(p => p.name));
    setIsSimulationRunning(true);
    setIsPaused(false);
    simulationControlRef.current = { shouldStop: false, shouldPause: false };
    
    const participants = selectedEnvironment.participants;
    
    // Resume from saved state or start fresh
    let startRound = resumeFrom?.currentRound || 0;
    let startPersona = resumeFrom?.currentPersonaIndex || 0;
    
    try {
      for (let round = startRound; round < 5; round++) {
        if (simulationControlRef.current.shouldStop) {
          console.log('🛑 Simulation stopped at round', round + 1);
          break;
        }
        
        if (simulationControlRef.current.shouldPause) {
          console.log('⏸️ Simulation paused at round', round + 1);
          setCurrentRound(round);
          return;
        }
        
        console.log(`🔄 Starting round ${round + 1} of 5`);
        setCurrentRound(round);
        
        let personaStart = (round === startRound) ? startPersona : 0;
        
        for (let i = personaStart; i < participants.length; i++) {
          // Check for pause/stop
          if (simulationControlRef.current.shouldStop) {
            console.log('🛑 Simulation stopped during personas loop');
            return;
          }
          
          if (simulationControlRef.current.shouldPause) {
            console.log('🛑 Simulation paused during personas loop');
            setPausedState({
              currentRound: round,
              currentPersonaIndex: i,
              environment: selectedEnvironment,
              chatHistory: chatHistory,
              timestamp: new Date().toISOString()
            });
            setCurrentPersonaIndex(i);
            return;
          }
          
          const persona = participants[i];
          setCurrentPersonaIndex(i);
          console.log(`🎯 Round ${round + 1}: ${persona.name} is about to speak...`);
          
          try {
            await simulatePersonaResponse(persona);
            console.log(`✅ ${persona.name} finished speaking`);
            
            // Pause between personas
            if (i < participants.length - 1 && !simulationControlRef.current.shouldStop && !simulationControlRef.current.shouldPause) {
              const pauseDuration = 1500;
              console.log(`⏸️ Pausing ${pauseDuration}ms before next persona...`);
              await new Promise(resolve => setTimeout(resolve, pauseDuration));
            }
            
          } catch (error) {
            console.error(`❌ Error with ${persona.name}:`, error);
            continue;
          }
        }
        
        // Pause between rounds
        if (round < 4 && !simulationControlRef.current.shouldStop && !simulationControlRef.current.shouldPause) {
          const roundPause = 2000;
          console.log(`🔄 Round ${round + 1} complete, pausing ${roundPause}ms before next round...`);
          await new Promise(resolve => setTimeout(resolve, roundPause));
        }
      }
      
      console.log('🎉 Auto-loop completed naturally');
      
    } catch (error) {
      console.error('💥 Error in auto-loop:', error);
      setError('Auto-loop simulation encountered an error: ' + error.message);
      setTimeout(() => setError(null), 5000);
    } finally {
      console.log('🏁 Auto-loop ending...');
      setIsSimulationRunning(false);
      setIsPaused(false);
      setPausedState(null);
    }
  };

  // Continue auto-loop function
  const continueAutoLoop = () => {
    if (pausedState) {
      handleAutoLoop(pausedState);
    } else {
      handleAutoLoop();
    }
  };

  const stopSimulation = () => {
    console.log('🛑 Stop button clicked - stopping simulation...');
    simulationControlRef.current.shouldStop = true;
    simulationControlRef.current.shouldPause = false;
    setIsSimulationRunning(false);
    setIsProcessing(false);
    setIsPaused(false);
    setPausedState(null);
    setSuccess('Simulation stopped');
    setTimeout(() => setSuccess(null), 3000);
  };

  const handleUserMessage = () => {
    if (!userMessage.trim()) return;
    
    const newMessage = {
      id: Date.now(),
      type: 'user',
      content: userMessage.trim(),
      timestamp: new Date().toLocaleTimeString()
    };
    
    addMessageToHistory(newMessage);
    setUserMessage('');
  };

  const exportChat = () => {
    const chatData = {
      environment: selectedEnvironment?.name,
      participants: selectedEnvironment?.participants.map(p => p.name),
      messages: chatHistory,
      exportedAt: new Date().toISOString(),
      totalMessages: chatHistory.length
    };
    
    const blob = new Blob([JSON.stringify(chatData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `loom-simulation-${selectedEnvironment?.name}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetSimulation = () => {
    simulationControlRef.current = { shouldStop: true, shouldPause: false };
    setSelectedEnvironment(null);
    setShowEnvironmentSelector(true);
    setChatHistory([]);
    setIsSimulationRunning(false);
    setIsProcessing(false);
    setIsPaused(false);
    setPausedState(null);
    setCurrentRound(0);
    setCurrentPersonaIndex(0);
    setUserMessage('');
    setError(null);
    setSuccess(null);
  };

  // Save Dialog Component
  const SaveSimulationDialog = () => (
    showSaveDialog && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl p-6 max-w-md w-full">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Save Simulation</h3>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Simulation Name
            </label>
            <input
              type="text"
              value={simulationName}
              onChange={(e) => setSimulationName(e.target.value)}
              placeholder={`${selectedEnvironment.name} - ${new Date().toLocaleDateString()}`}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyPress={(e) => e.key === 'Enter' && saveSimulation()}
            />
          </div>

          <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
            <p><strong>Environment:</strong> {selectedEnvironment.name}</p>
            <p><strong>Participants:</strong> {selectedEnvironment.participants?.length || 0}</p>
            <p><strong>Messages:</strong> {chatHistory.length}</p>
          </div>

          <div className="flex space-x-4">
            <button
              onClick={saveSimulation}
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Save Simulation
            </button>
            <button
              onClick={() => {
                setShowSaveDialog(false);
                setSimulationName('');
              }}
              className="flex-1 bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )
  );

  // Load Dialog Component
  const LoadSimulationDialog = () => (
    showLoadDialog && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Load Simulation</h3>
          
          <div className="flex-1 overflow-y-auto">
            {savedSimulations.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No saved simulations found.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {savedSimulations.map((simulation) => (
                  <div key={simulation.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-800">{simulation.name}</h4>
                        <p className="text-sm text-gray-600">
                          {simulation.environment_name} • {simulation.message_count || 0} messages
                        </p>
                        <p className="text-xs text-gray-500">
                          {simulation.created_at ? new Date(simulation.created_at).toLocaleDateString() : 'Unknown date'}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => loadSimulation(simulation)}
                          className="px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => deleteSimulation(simulation.id, simulation.name)}
                          className="px-3 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6">
            <button
              onClick={() => setShowLoadDialog(false)}
              className="w-full bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    )
  );

  // Status indicator component
  const SimulationStatus = () => (
    <div className="flex items-center space-x-4 text-sm mb-2">
      {isSimulationRunning && (
        <div className="flex items-center text-green-600">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
          Running (Round {currentRound + 1})
        </div>
      )}
      {isPaused && (
        <div className="flex items-center text-yellow-600">
          <Pause className="w-4 h-4 mr-1" />
          Paused
        </div>
      )}
      {autoSaveEnabled && chatHistory.length > 0 && (
        <div className="flex items-center text-blue-600">
          <Save className="w-3 h-3 mr-1" />
          Auto-saving (In-Memory)
        </div>
      )}
    </div>
  );

  // Environment Selector View
  if (showEnvironmentSelector) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-6">Select an Environment</h2>
          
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
          
          {environments.length === 0 ? (
            <div className="text-center py-12">
              <MessageCircle className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">No Environments Available</h3>
              <p className="text-gray-500 mb-6">Create an environment first to start running simulations.</p>
              <button
                onClick={() => setCurrentPage('create-environment')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Environment
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {environments.map(env => (
                <div key={env.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-center mb-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-green-600 rounded-full flex items-center justify-center text-white">
                      <Settings className="w-6 h-6" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-xl font-semibold">{env.name}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        env.interactionMode === 'auto-loop' || env.interaction_mode === 'auto-loop' ? 'bg-green-100 text-green-700' :
                        env.interactionMode === 'manual' || env.interaction_mode === 'manual' ? 'bg-blue-100 text-blue-700' :
                        'bg-purple-100 text-purple-700'
                      }`}>
                        {(env.interactionMode || env.interaction_mode || '').replace('-', ' ')}
                      </span>
                    </div>
                  </div>
                  
                  {env.description && (
                    <p className="text-gray-600 mb-4">{env.description}</p>
                  )}
                  
                  <div className="mb-4">
                    <p className="text-sm text-gray-700 mb-2">
                      <strong>Participants:</strong> {env.participants?.length || 0}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {env.participants?.map(participant => (
                        <span key={participant.id} className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                          {participant.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <p className="text-sm text-gray-600">
                      <strong>Word Limit:</strong> {env.wordLimit || env.word_limit || 200} words
                    </p>
                    {(env.humanModerator || env.human_moderator) && (
                      <p className="text-sm text-green-600">
                        <strong>Human Moderator:</strong> Enabled
                      </p>
                    )}
                  </div>
                  
                  {(env.startingPrompt || env.starting_prompt) && (
                    <div className="mb-4 p-3 bg-gray-50 rounded">
                      <p className="text-xs font-medium text-gray-600 mb-1">STARTING PROMPT</p>
                      <p className="text-sm text-gray-700">
                        "{(env.startingPrompt || env.starting_prompt).substring(0, 100)}
                        {(env.startingPrompt || env.starting_prompt).length > 100 && '..."'}
                      </p>
                    </div>
                  )}
                  
                  <button
                    onClick={() => startSimulation(env)}
                    disabled={!env.participants || env.participants.length === 0}
                    className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    {!env.participants || env.participants.length === 0 ? 'No Participants' : 'Start Simulation'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main Simulation View
  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">{selectedEnvironment.name}</h2>
              <p className="text-gray-600">
                {selectedEnvironment.participants?.length || 0} participants • {(selectedEnvironment.interactionMode || selectedEnvironment.interaction_mode || '').replace('-', ' ')} mode
              </p>
              <SimulationStatus />
            </div>
            
            <div className="flex flex-col items-end space-y-3">
              {/* Auto-save toggle */}
              <label className="flex items-center px-3 py-1 bg-gray-100 rounded-lg text-sm">
                <input
                  type="checkbox"
                  checked={autoSaveEnabled}
                  onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                  className="mr-2"
                />
                Auto-save (In-Memory)
              </label>
              
              {/* Control buttons */}
              <div className="flex space-x-3">
                {/* Save Button */}
                <button
                  onClick={() => {
                    setSimulationName(`${selectedEnvironment.name} - ${new Date().toLocaleDateString()}`);
                    setShowSaveDialog(true);
                  }}
                  disabled={chatHistory.length === 0}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </button>

                {/* Load Button */}
                <button
                  onClick={() => setShowLoadDialog(true)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center"
                >
                  <FolderOpen className="w-4 h-4 mr-2" />
                  Load
                </button>

                {/* Auto-loop Controls */}
                {(selectedEnvironment.interactionMode === 'auto-loop' || selectedEnvironment.interaction_mode === 'auto-loop') && (
                  <>
                    {!isSimulationRunning && !isPaused && (
                      <button
                        onClick={() => handleAutoLoop()}
                        disabled={!selectedEnvironment.participants?.length}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors flex items-center"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Start Auto-Loop
                      </button>
                    )}
                    
                    {isSimulationRunning && !isPaused && (
                      <button
                        onClick={pauseSimulation}
                        className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors flex items-center"
                      >
                        <Pause className="w-4 h-4 mr-2" />
                        Pause
                      </button>
                    )}
                    
                    {isPaused && (
                      <button
                        onClick={resumeSimulation}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Resume
                      </button>
                    )}
                    
                    {(isSimulationRunning || isPaused) && (
                      <button
                        onClick={stopSimulation}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center"
                      >
                        <Square className="w-4 h-4 mr-2" />
                        Stop
                      </button>
                    )}
                  </>
                )}

                <button
                  onClick={exportChat}
                  disabled={chatHistory.length === 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </button>

                <button
                  onClick={resetSimulation}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Participants Bar */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <div className="flex space-x-4 overflow-x-auto">
            {selectedEnvironment.participants?.map(participant => (
              <div key={participant.id} className="flex-shrink-0 flex items-center space-x-2">
                <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                  {participant.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium">{participant.name}</p>
                  <p className="text-xs text-gray-500">{participant.llm?.split(' ')[0]}</p>
                </div>
                {(selectedEnvironment.interactionMode === 'manual' || selectedEnvironment.interaction_mode === 'manual') && (
                  <button
                    onClick={() => simulatePersonaResponse(participant)}
                    disabled={isProcessing}
                    className={`text-xs px-2 py-1 rounded transition-colors ${
                      selectedPersonaForManual?.id === participant.id
                        ? 'bg-green-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-400'
                    }`}
                  >
                    {selectedPersonaForManual?.id === participant.id ? 'Thinking...' : 'Speak'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div ref={chatRef} className="flex-1 overflow-y-auto p-6 space-y-4">
            {chatHistory.length === 0 && !isProcessing && (
              <div className="text-center text-gray-500 py-12">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Simulation ready. Start the conversation!</p>
                {(selectedEnvironment.interactionMode === 'auto-loop' || selectedEnvironment.interaction_mode === 'auto-loop') && (
                  <p className="text-sm mt-2">Click "Start Auto-Loop" to begin automatic conversation.</p>
                )}
                {(selectedEnvironment.interactionMode === 'manual' || selectedEnvironment.interaction_mode === 'manual') && (
                  <p className="text-sm mt-2">Click "Speak" next to a persona to have them respond.</p>
                )}
              </div>
            )}
            
            {chatHistory.map(message => (
              <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-3xl rounded-lg p-4 ${
                  message.type === 'system' 
                    ? 'bg-yellow-50 border border-yellow-200 text-yellow-800 text-center w-full'
                    : message.type === 'user'
                    ? 'bg-blue-600 text-white'
                    : message.type === 'error'
                    ? 'bg-red-50 border border-red-200 text-red-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {message.type === 'ai' && (
                    <div className="flex items-center mb-2">
                      <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white text-xs font-semibold mr-2">
                        {message.persona?.charAt(0)}
                      </div>
                      <span className="font-semibold text-sm">{message.persona}</span>
                      <span className="text-xs text-gray-500 ml-2">
                        via {message.llm?.split(' ')[0]} {message.isRealAI ? '🤖' : '🎭'}
                      </span>
                    </div>
                  )}
                  {message.type === 'user' && (
                    <div className="flex items-center mb-2">
                      <span className="font-semibold text-sm">You</span>
                    </div>
                  )}
                  <p className="text-sm leading-relaxed">{message.content}</p>
                  <p className="text-xs opacity-70 mt-2">{message.timestamp}</p>
                </div>
              </div>
            ))}
            
            {isProcessing && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg p-4 flex items-center">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span className="text-sm text-gray-600">
                    {selectedPersonaForManual ? `${selectedPersonaForManual.name} is thinking...` : 'AI is thinking...'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* User Input (for mixed/manual modes) */}
          {(selectedEnvironment.interactionMode === 'mixed' || selectedEnvironment.interaction_mode === 'mixed' || 
            selectedEnvironment.humanModerator || selectedEnvironment.human_moderator) && (
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-3">
                <input
                  type="text"
                  value={userMessage}
                  onChange={(e) => setUserMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleUserMessage()}
                  placeholder="Type your message..."
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={handleUserMessage}
                  disabled={!userMessage.trim()}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Dialog Components */}
      {SaveSimulationDialog()}
      {LoadSimulationDialog()}
    </div>
  );
};

export default Simulation;
