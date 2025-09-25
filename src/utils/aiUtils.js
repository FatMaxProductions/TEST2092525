// AI API Integration Utilities
// utils/aiUtils.js

export const buildSystemPrompt = (persona) => {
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

  if (persona.knowledge_hub) {
    prompt += `Background and Knowledge:\n${persona.knowledge_hub}\n\n`;
  }

  prompt += `IMPORTANT: Stay in character as ${persona.name}. Respond based on your traits, role, and background. Keep responses conversational and authentic to your personality.`;

  return prompt;
};

export const callOpenAI = async (messages, persona, apiKey) => {
  if (!apiKey) {
    throw new Error('OpenAI API key not configured');
  }

  const systemPrompt = buildSystemPrompt(persona);
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        }))
      ],
      max_tokens: persona.word_limit || 200,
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

export const callClaude = async (messages, persona, apiKey) => {
  if (!apiKey) {
    throw new Error('Claude API key not configured');
  }

  const systemPrompt = buildSystemPrompt(persona);

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-sonnet-20240229',
      max_tokens: persona.word_limit || 200,
      system: systemPrompt,
      messages: messages.map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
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

export const getSimulatedResponse = (persona) => {
  const responses = [
    `As ${persona.name}, given my role as ${persona.role}, I think we should approach this systematically. My experience tells me that this situation requires careful consideration of all stakeholders involved.`,
    
    `Speaking from my perspective as ${persona.role}, I'd like to challenge some assumptions here. We're looking at this from a narrow perspective, and I believe we need to expand our thinking beyond conventional solutions.`,
    
    `I appreciate the different viewpoints being shared. From my analytical perspective, I see several patterns emerging that we should address. Let me break down what I'm observing and propose a path forward.`,
    
    `This reminds me of a similar situation I encountered before. The key insight I gained was that sustainable solutions often require us to balance competing priorities rather than choosing sides.`,
    
    `I'm curious about the underlying motivations here. If we dig deeper into the 'why' behind these surface-level issues, I think we'll find more creative and effective approaches to resolution.`
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
};

export const callRealAI = async (persona, conversationHistory, apiKeys) => {
  try {
    let response;
    
    if (persona.llm === 'ChatGPT (OpenAI)' && apiKeys.openai && apiKeys.openai !== '••••••••') {
      response = await callOpenAI(conversationHistory, persona, apiKeys.openai);
    } else if (persona.llm === 'Claude (Anthropic)' && apiKeys.claude && apiKeys.claude !== '••••••••') {
      response = await callClaude(conversationHistory, persona, apiKeys.claude);
    } else {
      return getSimulatedResponse(persona);
    }

    return response;
  } catch (error) {
    console.error(`AI API Error for ${persona.name}:`, error);
    return `[${persona.name}]: ${error.message}. Falling back to simulated response: ${getSimulatedResponse(persona)}`;
  }
};