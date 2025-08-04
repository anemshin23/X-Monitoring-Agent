# X Monitoring Bot 

An X monitoring and analysis bot built with ElizaOS that identifies relevant tweets then generates draft replies and sends them to Discord for review.

## Features

- **Tweet Monitoring**: Monitors X home timeline for relevant content
- **Relevance Scoring**: Uses LLM to score tweets on a 0-100 scale based on relevance to your company
- **Draft Reply**: Creates draft replies for relevant tweets
- **Discord Integration**: Sends tweet analysis and draft replies to a Discord channel for review
- **Knowledge Base Integration**: Uses academic research and documentation to inform analysis

## Getting Started

Before setting up this bot, you'll need:

1. **X Developer Account** 
   - Create a Project and App in the [X Developer Portal](https://developer.x.com/en)
   - Generate API keys and access tokens
    - Make sure you save TWITTER_API_KEY, TWITTER_API_SECRET_KEY, TWITTER_ACCESS_TOKEN, and TWITTER_ACCESS_TOKEN_SECRET to later put in t e environment file
   - Enable v2 API access

2. **Discord Bot**
   - Create a Discord application and bot
   - Save the bot token and channel ID to later put in DISCORD_APPLICATION_ID and DISCORD_API_TOKEN in the environment file
   - Save the channel ID to later paste into channelID under the Discord section in the character file
   - Ensure the bot has permission to send messages and view messages in the target channel

3. **OpenRouter API Key** 
   - Sign up at [OpenRouter](https://openrouter.ai/) to create an OpenRouter API Key
   - Generate an API key for LLM access and save your key to paste it in the environment file
   - **Note** Can use other model providers like OpenAI, but make sure you change the modelProvider in settings of character.ts and the secrets in character.ts (for example in secrets instead of OPENROUTER_API_KEY, you would have OPENAI_API_KEY)


### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd my-agent
```

### 2. Install Dependencies

```bash
# Using pnpm (recommended)
pnpm install

# Or using npm
npm install

# Or using bun
bun install
```

### 3. Environment Configuration

Create a `.env` file in the root directory:

```env
# OpenAI/OpenRouter API Key
OPENROUTER_API_KEY=your_openrouter_api_key_here

# Discord Configuration
DISCORD_APPLICATION_ID=your_discord_application_id
DISCORD_API_TOKEN=your_discord_bot_token

# Twitter API Credentials
TWITTER_API_KEY=your_twitter_api_key
TWITTER_API_SECRET_KEY=your_twitter_api_secret_key
TWITTER_ACCESS_TOKEN=your_twitter_access_token
TWITTER_ACCESS_TOKEN_SECRET=your_twitter_access_token_secret
```

### 4. Knowledge Base Setup

The bot uses knowledge files to inform its analysis. Place your research documents in the `knowledge/` directory and reference them in the knowledge section of the character file.


## Production Mode

```bash
# Build the project
pnpm build

# Start the bot
pnpm start
```

## Deployment

### Railway Deployment (Recommended)

For production deployment, we recommend using Railway's cloud platform. Railway provides automatic deployments, environment variable management, and monitoring.

**Quick Deploy:**
1. **Fork or clone** this repository to your GitHub account
2. **Sign up** for [Railway](https://railway.app) and connect your GitHub
3. **Create a new project** and select this repository
4. **Add environment variables** in Railway's dashboard
5. **Deploy** - Railway will automatically build and run your bot


### Local Deployment

For local development and testing:


## Character Configuration (`src/character.ts`)

The bot's behavior is controlled by the character configuration

#### Twitter Monitoring Settings

```typescript
twitter: {
  // API request parameters
  requestParams: {
    max_results: 20,                   
    "tweet.fields": ["created_at", "author_id", "text"],
    "exclude": ["retweets", "replies"] 
  },
  
  // Monitoring configuration
  monitoringConfig: {
    checkInterval: 900000,              
    maxDaysBack: 3,                    
    relevanceThreshold: 70,            
    enableDebugTrigger: true,          
    debugTriggerDelay: 2000        
  },
  
  // Relevance scoring configuration
  relevanceScoring: {
    rubric: {
      "90-100": "Direct discussion of...",
      "80-89": "Strong connection to...",
      "70-79": "Relevant to...",
      // ... more scoring criteria
    },
    //Topics to focus on
    topics: [
      "Topic 1",
      "Topoc 2",
      // ... more topics
    ]
  },
  
  // Draft reply configuration
  draftReply: {
    maxTokens: 200, 
    temperature: 0.7, 
    maxDiscordLength: 1900, 
    prompt: "Write ONLY the reply you would post on Twitter..."
  }
}
```

#### Discord Configuration

```typescript
discord: {
  enabled: true,
  notifyOnTweet: true,
  channelId: 'your_discord_channel_id' 
}
```

#### Model Configuration

```typescript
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
}
```

## Customizing Relevance Scoring

Modify the `relevanceScoring` section in `character.ts` to adjust:

- **Scoring rubric**: Define what makes a tweet relevant. Best to keep descriptions clear and specific, use consistent language, and include examples. Since the knowledge files are relatively large, better to keep the rubric on the shorter side but make it concise and clear.
- **Topics**: Specify which subjects to focus on. There is no limit on how many you can add.
- **Relevance Threshold**: Set the minimum score for processing tweets (right now set to 70)

## Adjusting Monitoring Frequency

Change the `checkInterval` in `monitoringConfig` to adjust how often the bot checks for new tweets; change this based on the rate limits:

- `300000` = 5 minutes
- `900000` = 15 minutes (default)
- `1800000` = 30 minutes

## Specific Features

### 1. Tweet Monitoring
- The bot monitors your Twitter home timeline every 30 minutes (configurable)
- Fetches up to 20 recent tweets (configurable)
- Filters out retweets and replies 

### 2. Relevance Analysis
- Each tweet is scored on a 0-100 scale using an LLM
- The scoring considers your knowledge base and expertise areas
- Only tweets above the relevance threshold (default: 70) are processed

### 3. Draft Reply Generation
- For relevant tweets, the bot generates a draft reply
- Uses your knowledge base and character configuration
- Keeps replies under 200 characters (X limit)

### 4. Discord Notification
- Sends tweet URL, relevance score, and draft reply to Discord
- Includes formatting for easy reading
- Truncates long content to fit Discord limits


## Common Errors

### 1. Twitter API Errors

**a. Error 401 - Unauthorized**

**What it means**: Authentication failed - invalid or missing API credentials.

**Causes**:
- Invalid API keys (`TWITTER_API_KEY`, `TWITTER_API_SECRET_KEY`)
- Invalid access tokens (`TWITTER_ACCESS_TOKEN`, `TWITTER_ACCESS_TOKEN_SECRET`)
- Expired tokens
- Revoked app permissions

**Solution**: 
- Verify all Twitter API credentials in your `.env` file
- Regenerate API keys and tokens in the Twitter Developer Portal
- Ensure your Twitter app has the correct permissions enabled

**b. Error 403 - Client Forbidden**

**Solution**: 
- Create a Project in the Twitter Developer Portal and attach your App to it.

**c. Error 429 - Rate Limit Exceeded**

**Solution**: 
- Increase `checkInterval` to reduce API calls
- Reduce `max_results` in `requestParams`

### 2. Discord Integration Errors

**a. Error 401 - Unauthorized**

**What it means**: Discord bot authentication failed.

**Causes**:
- Invalid bot token (`DISCORD_API_TOKEN`)
- Wrong application ID (`DISCORD_APPLICATION_ID`)

**Solution**:
- Verify your Discord bot token in the `.env` file
- Regenerate the bot token in the Discord Developer Portal if needed
- Ensure the application ID matches your Discord app

**b. "Discord service or client not available"**
**Solution**: 
- Verify Discord bot token is correct
- Ensure bot has permission to send messages to the channel
- Check that the channel ID is correct

**c. "Could not find channel"**
**Solution**: 
- Verify the channel ID in your Discord configuration
- Ensure the bot has been added to the server
- Check bot permissions

### 3. Model Provider API Errors

**a. Error 401 - Unauthorized**

**What it means**: Invalid or expired API key.

**Causes**:
- Insufficient account credits
- Account suspended or deactivated

**Solution**:
- Verify your API key in the `.env` file
- Check your account status and remaining credits
- Generate a new API key if needed

### 4. Environment Variable Issues

**a. "OPENROUTER_API_KEY is required"**
**Solution**: 
- Add your API key to the `.env` file
- Restart the bot after adding environment variables

## Debug Mode

Enable debug mode to test the bot without waiting for real tweets:

```typescript
debug: {
  enableImmediateTest: true,
  fakeTweetData: {
    id_str: '1234567890',
    text: 'What do you think about...?',
    username: 'TestBot'
  }
}
```

## Monitoring and Logs

- **Tweet Detection**: Logs when tweets are found
- **Relevance Scoring**: Shows relevance scores for processed tweets
- **Discord Notifications**: Confirms when messages are sent
- **Error Handling**: Logs API errors and retry attempts
- **Credential Rotation**: Shows when switching between API credentials


## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/new-feature`)
3. Commit your changes (`git commit -m 'Add some new feature'`)
4. Push to the branch (`git push origin feature/new-feature`)
5. Open a Pull Request

## Citation 

  ```markdown
  ## Built With
  - [ElizaOS](https://github.com/elizaos/eliza) - AI Agent Operating System
  ```



