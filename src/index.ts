//import eliza core type
import {
  logger,
  type Character,
  type IAgentRuntime,
  type Project,
  type ProjectAgent,
  ModelType,
} from '@elizaos/core';

import * as fs from 'fs'; 
import { myCharacter } from './character'; 
import { TwitterApi } from 'twitter-api-v2';

import 'dotenv/config';

export const character: Character = myCharacter; 

const initCharacter = ({ runtime }: { runtime: IAgentRuntime }) => { 
  logger.info('Initializing character');
  logger.info('Name: ', character.name);
    
  // Check for required API keys
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is required. Please add it to your .env file.");
  }
  if (!process.env.TWITTER_API_KEY || !process.env.TWITTER_API_SECRET_KEY || !process.env.TWITTER_ACCESS_TOKEN || !process.env.TWITTER_ACCESS_TOKEN_SECRET) {
    throw new Error("All four Twitter API keys/tokens are required. Please add them to your .env file.");
  }
  if (!(character.settings as any).discord?.channelId) {
    console.warn("Discord channel ID not configured. Tweets won't be sent to Discord.");
  }

  logger.info('Character initialization complete');
  
  
  // Twitter monitoring; elizaos/plugin-twitter is not working as expected, so using direct API calls
  logger.info('Starting DIRECT Twitter monitoring (using home timeline endpoint)...');
  
  const twitterClient = new TwitterApi({
    appKey: process.env.TWITTER_API_KEY!,
    appSecret: process.env.TWITTER_API_SECRET_KEY!,
    accessToken: process.env.TWITTER_ACCESS_TOKEN!,
    accessSecret: process.env.TWITTER_ACCESS_TOKEN_SECRET!,
  });

  // Helper to pause for a given ms
  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  // Main monitoring function using home timeline endpoint
  const startHomeTimelineMonitoring = async () => {
    try {
      logger.info('[HomeTimeline Monitor] Fetching your user ID...');
      const me = await twitterClient.v2.me();
      const myUserId = me.data.id;
      logger.info(`[HomeTimeline Monitor] Monitoring home timeline for user ID: ${myUserId}`);

      // Track last tweet ID to avoid duplicates
      let lastTweetId: string | undefined = undefined;

      // Monitoring loop
      setInterval(async () => {
        try {
          logger.info('[HomeTimeline Monitor] Checking for new tweets in home timeline...');
          const requestParams: any = { 
            ...(character.settings as any).twitter.requestParams,
            expansions: ['author_id'],
            'user.fields': ['username']
          };
          if (lastTweetId) requestParams.since_id = lastTweetId;
          // Use the home timeline endpoint
          const timeline = await twitterClient.v2.get(`users/${myUserId}/timelines/reverse_chronological`, requestParams);
          if (timeline.data && Array.isArray(timeline.data)) {
            const maxDaysBack = (character.settings as any).twitter.monitoringConfig.maxDaysBack;
            for (const tweet of timeline.data) {
              const tweetDate = new Date(tweet.created_at);
              const cutoffDate = new Date();
              cutoffDate.setDate(cutoffDate.getDate() - maxDaysBack);
              if (tweetDate < cutoffDate) continue;
              
              // Find the username from the includes.users array
              const user = timeline.includes?.users?.find((u: any) => u.id === tweet.author_id);
              const username = user?.username || tweet.author_id;
              
              const tweetData = {
                id_str: tweet.id,
                text: tweet.text,
                username: username
              };
              (global as any).trackTweetFound(tweetData);
              lastTweetId = tweet.id;
            }
          } else {
            logger.info('[HomeTimeline Monitor] No new tweets found in home timeline.');
          }
        } catch (e) {
          logger.warn('[HomeTimeline Monitor] Error fetching home timeline:', e);
        }
      }, (character.settings as any).twitter.monitoringConfig.checkInterval);

    } catch (e) {
      logger.error('[HomeTimeline Monitor] Failed to initialize monitoring:', e);
      if (e.data) logger.error('Twitter API error details:', JSON.stringify(e.data, null, 2));
    }
  };

  startHomeTimelineMonitoring();


  // Debug trigger
  if ((character.settings as any).debug?.enableImmediateTest) {
    console.log('--- Triggering immediate debug test of trackTweetFound ---');
    const fakeTweetData = (character.settings as any).debug.fakeTweetData;
    const debugDelay = (character.settings as any).twitter.monitoringConfig.debugTriggerDelay;
    setTimeout(() => (global as any).trackTweetFound(fakeTweetData), debugDelay);
  }


  // Tracks tweet detection
  (global as any).trackTweetFound = async (tweetData: any) => {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`\n[${timestamp}] TWEET FOUND!`);

    // Relevance check
    let knowledgeContext = '';
    try {
      for (const filePathRaw of character.knowledge) {
        if (typeof filePathRaw === 'string' && fs.existsSync(filePathRaw)) {
          const content = fs.readFileSync(filePathRaw, 'utf8');
          knowledgeContext += `\n---\nContent from ${filePathRaw}:\n${content.substring(0, content.length - 1)}\n`;
        }
      }
    } catch (err) {
      console.error('   • ERROR: Failed to read knowledge files.', err);
    }

    // Build relevance prompt using character config
    const rubric = (character.settings as any).twitter.relevanceScoring.rubric;
    const topics = (character.settings as any).twitter.relevanceScoring.topics;
    const rubricText = Object.entries(rubric).map(([range, desc]) => `- **${range}**: ${desc}`).join('\n');
    const topicsText = topics.map(topic => `- ${topic}`).join('\n');

    const relevancePrompt = `${character.system}\n\nKnowledge:\n${knowledgeContext}\n\nTweet:\n"${tweetData.text}"\n\nRate the relevance of this tweet to your expertise on a scale of 0-100 using this rubric:

    
**SCORING RUBRIC:**
${rubricText}

**SPECIFIC TOPICS TO LOOK FOR:**
${topicsText}

Respond with only the number (e.g., "85" or "23").`;
// Above code gets the scoring rubric and topics from the character config

    let relevanceScore = 0;
    const relevanceThreshold = (character.settings as any).twitter.monitoringConfig.relevanceThreshold;
    
    try {
      const modelConfig = (character.settings as any).models.relevance;
      const relevanceResponse = await runtime.useModel(modelConfig.type, {
        prompt: relevancePrompt,
        maxTokens: modelConfig.maxTokens,
        temperature: modelConfig.temperature,
      });

      const relevanceText = typeof relevanceResponse === 'string' ? relevanceResponse : (relevanceResponse as any)?.text || (relevanceResponse as any)?.choices?.[0]?.text || '0';
      
      // Gets the numerical score
      relevanceScore = parseInt(relevanceText.replace(/\D/g, '')) || 0;
      

      if (relevanceScore < relevanceThreshold) {
        return;
      }

    } catch (err) {
      console.error('   • ERROR: Failed to check relevance.', err);
      return;
    }

    // Draft reply generation
    const draftConfig = (character.settings as any).twitter.draftReply;
    const draftPrompt = `${character.system}\n\nKnowledge:\n${knowledgeContext}\n\nTweet:\n"${tweetData.text}"\n\n${draftConfig.prompt}`;

    try {
      const modelConfig = (character.settings as any).models.draftReply;
      const draftReply = await runtime.useModel(modelConfig.type, {
        prompt: draftPrompt,
        maxTokens: modelConfig.maxTokens,
        temperature: modelConfig.temperature,
      });

      const draftText = typeof draftReply === 'string' ? draftReply : (draftReply as any)?.text || (draftReply as any)?.choices?.[0]?.text || '[No draft reply generated]';
      
      // Truncate the draft text to fit Discord's character limit
      const maxDiscordLength = draftConfig.maxDiscordLength;
      const truncatedDraftText = draftText.length > maxDiscordLength 
        ? draftText.substring(0, maxDiscordLength) + '...'
        : draftText;

      // Sends to Discord
      if ((character.settings as any).discord?.notifyOnTweet) {
        const channelId = (character.settings as any).discord.channelId;
        if (channelId) {
          try {
            const tweetUrl = `https://x.com/${tweetData.username}/status/${tweetData.id_str}`;
            const message = `**New Tweet from @${tweetData.username}:**\n\n${tweetUrl}\n\n**Relevance Score:** ${relevanceScore}/100\n\n**Draft Reply:**\n>>> ${truncatedDraftText}`;
            

            const discordService = (runtime.services as any).get('discord');

            if (discordService && discordService.client && discordService.client.channels) {
              discordService.client.channels.fetch(channelId)
                .then(channel => {
                  if (channel && 'send' in channel && typeof channel.send === 'function') {
                    channel.send(message);
                    console.log(`   • Sent to Discord: YES (Channel: ${channelId})`);
                  } else {
                    console.error('   • ERROR: Could not find channel or it is not a text-based channel.');
                  }
                })
                .catch(err => {
                  console.error('   • ERROR: Failed to fetch Discord channel.', err);
                });
            } else {
              console.error('   • ERROR: Discord service or client not available.');
            }
          } catch (error) {
            console.error('   • ERROR: Failed to send message to Discord.', error);
          }
        } else {
          console.warn('   • Sending to Discord: NO (Channel ID not configured)');
        }
      } else {
        console.log('   • Sending to Discord: NO (Notifications disabled)');
      }
    } catch (err) {
      console.error('   • ERROR: Failed to generate draft reply.', err);
    }
  };
};

export const projectAgent: ProjectAgent = {
  character,
  init: async (runtime: IAgentRuntime) => await initCharacter({ runtime }),
};

const project: Project = {
  agents: [projectAgent],
};

export default project;