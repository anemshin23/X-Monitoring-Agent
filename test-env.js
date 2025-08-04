import "dotenv/config";
console.log("=== Environment Variable Test ===");
console.log("DISCORD_TOKEN:", process.env.DISCORD_TOKEN ? "Present" : "Missing");
console.log("TWITTER_API_KEY:", process.env.TWITTER_API_KEY ? "Present" : "Missing");
console.log("TWITTER_API_SECRET_KEY:", process.env.TWITTER_API_SECRET_KEY ? "Present" : "Missing");
console.log("TWITTER_ACCESS_TOKEN:", process.env.TWITTER_ACCESS_TOKEN ? "Present" : "Missing");
console.log("TWITTER_ACCESS_TOKEN_SECRET:", process.env.TWITTER_ACCESS_TOKEN_SECRET ? "Present" : "Missing");
