# Gemini API Key Rotation Setup

## Overview
The CrewAI Blackjack simulation now supports **automatic API key rotation** for Google Gemini. This helps distribute API load across multiple keys and automatically switches to backup keys when rate limits are hit.

## How It Works

1. **Round-robin rotation**: Each time agents are created, the system cycles to the next available Gemini API key
2. **Automatic retry on rate limits**: When a Gemini API rate limit error occurs mid-round, the system:
   - Rotates to the next available key
   - Recreates agents with the new key
   - Retries the current round
   - Falls back to generic responses only if all keys are exhausted

## Configuration

### Adding Multiple API Keys

You can configure multiple Gemini API keys in Replit Secrets:

1. **Primary Key** (always checked first):
   - Secret name: `GEMINI_API_KEY`
   - Your main Google AI Studio API key

2. **Backup Keys** (numbered sequentially):
   - Secret name: `GEMINI_API_KEY_1`
   - Secret name: `GEMINI_API_KEY_2`
   - Secret name: `GEMINI_API_KEY_3`
   - ... and so on

### Example Setup

```
GEMINI_API_KEY=AIzaSy...abc123
GEMINI_API_KEY_1=AIzaSy...def456
GEMINI_API_KEY_2=AIzaSy...ghi789
```

The system will automatically detect and load all numbered keys on startup.

## Getting Additional Gemini API Keys

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a new API key for each backup you want
3. Each free key has its own quota (50 requests/day)
4. Add each key to Replit Secrets with numbered names

## Benefits

- **Extended Quota**: With 3 keys, you effectively get 150 requests/day (50 × 3)
- **Automatic Failover**: No manual intervention needed when a key hits its limit
- **Seamless Experience**: Simulation continues running even during high usage
- **Load Distribution**: Keys are rotated evenly across rounds

## Monitoring

When key rotation occurs, you'll see these messages in the activity log:

- "Gemini rate limit hit - rotating to next API key..."
- "Successfully switched to backup API key!"
- "All API keys rate limited. Using fallback responses." (when all keys exhausted)

## Notes

- Rotation is only triggered when a rate limit error is detected
- If you have only one key configured, the system works normally without rotation
- The system remembers which key it's currently using across rounds
- Keys cycle continuously (after the last key, it goes back to the first)
