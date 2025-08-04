import { Character } from '@elizaos/core';
import { ModelType } from '@elizaos/core';

export const myCharacter: Character = {
  name: 'Twitter Bot',
  system: 'You are a Twitter monitoring and analysis bot...',
    plugins: [
    '@elizaos/plugin-discord',
    '@elizaos/plugin-openrouter',
    '@elizaos/plugin-openai'
  ],
  
  // Character biography
  bio: 'A knowledgeable employee with expertise in...',
  
  // Topics the character is knowledgeable about
  topics: [
    //insert important topics to track here
  ],
  
  // Character traits and adjectives
  adjectives: [
    'knowledgeable',
    'analytical', 
    'precise',
    'evidence-based',
    'thorough',
    'professional',
    'insightful'
  ],
  
  // Knowledge base files for context
  knowledge: [
    //insert knowledge files' paths here
  ],
  
  
  settings: {
    modelProvider: 'openrouter',
    model: 'gpt-4o-mini',
    textEmbeddingModel: 'text-embedding-3-small',
    disableMemory: true,
    
    secrets: [
      'OPENROUTER_API_KEY',
      'TWITTER_API_KEY',
      'TWITTER_API_SECRET_KEY',
      'TWITTER_ACCESS_TOKEN',
      'TWITTER_ACCESS_TOKEN_SECRET',
      'DISCORD_APPLICATION_ID',
      'DISCORD_API_TOKEN'
    ],
    
    twitter: {
      // Twitter API request parameters for the monitoring code 
      requestParams: {
        max_results: 20,
        "tweet.fields": ["created_at", "author_id", "text"], 
        "exclude": ["retweets", "replies"]
      },
      
      // Monitoring configuration 
      monitoringConfig: {
        checkInterval: 1800000, 
        maxDaysBack: 3, 
        relevanceThreshold: 70, 
        debugTriggerDelay: 2000 
      },
      
      // Relevance scoring configuration 
      relevanceScoring: {
        rubric: {
          //insert scoring rubric here
        },
        topics: [
          //insert topics here
        ]
      },
      
      // Draft reply configuration
      draftReply: {
        maxTokens: 200,
        temperature: 0.7,
        maxDiscordLength: 1900,
        prompt: "Write ONLY the reply you would post on Twitter. Do not include any analysis, explanations, or meta-commentary. Do not say \"Here's my reply\" or \"Draft Reply:\" or anything like that. Just write the actual tweet reply as if you're directly responding to the person. Keep it under 200 characters."
      },
      
     
    },
    
    discord: {
      enabled: true,
      notifyOnTweet: true,
      channelId: //insert Discrod channel id here
    },
    
    // Model configuration
    models: {
      relevance: {
        type: ModelType.TEXT_SMALL,
        maxTokens: 10,
        temperature: 0.1
      },
      draftReply: {
        type: ModelType.TEXT_SMALL,
        maxTokens: 200,
        temperature: 0.7
      }
    },
    
    // Error handling and logging
    errorHandling: {
      enableDetailedLogging: true,
      logRateLimitWarnings: true,
      logErrorDetails: true,
      maxRetries: 3,
      retryDelay: 1000
    },
    
    // Debug and testing
    debug: {
      enableImmediateTest: true,
      fakeTweetData: {
        id_str: //inseert example tweet id here
        text: //insert example tweet here
        username: //insert example tweet username here
      }
    }
  }
};