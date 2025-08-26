# Mkmatch.world

> This is a Next.js project for solving issues faced by Mario Kart World players
> who want to avoid intermission tracks.

> **Live site:** [https://mkmatch.world](https://mkmatch.world)

> **Note:** This project is under heavy development and some features may not
> work. A full release is expected mid-September.

---

## Environmental Variables

Set the following environment variables in your `.env` file:

```env
# Auth.js secret for login
AUTH_SECRET=your_auth_secret

# MongoDB connection string
MONGODB_URI="mongodb://localhost:27017/"

# Trust host for Auth.js
AUTH_TRUST_HOST='true'

# Google OAuth
AUTH_GOOGLE_ID=your_google_id
AUTH_GOOGLE_SECRET=your_google_secret

# Microsoft OAuth
AUTH_MICROSOFT_ENTRA_ID_ID=your_ms_id
AUTH_MICROSOFT_ENTRA_ID_SECRET=your_ms_secret
AUTH_MICROSOFT_ENTRA_ID_ISSUER=https://login.microsoftonline.com/common/v2.0

# Twitter OAuth
AUTH_TWITTER_ID=your_twitter_id
AUTH_TWITTER_SECRET=your_twitter_secret

# Discord OAuth
AUTH_DISCORD_ID=your_discord_id
AUTH_DISCORD_SECRET=your_discord_secret

# Used by Jose to verify cookie containing the user's id
JWT_SECRET=your_jwt_secret

# (Optional) OpenAI API Key for moderation
OPENAI_API_KEY=your_openai_key
```

---

## Development & Running

To run for development:

```bash
npm run dev
```

To run for production:

```bash
npm run build && npm run start
```

---

## Technologies Used

- **Tailwind CSS** for styling
- **OpenAI Moderation** endpoint for verifying user names/profile images
- **Redis** for fast, in-memory race data
- **MongoDB** for persistent user storage
- **Server Sent Events** for efficient client updates every 5 seconds
- **Background workers** to maintain race state

---

## Building Workers

This project relies on a casual worker and ranked worker to run background tasks
on races in the Redis database.

To build these workers:

```bash
cd builtWorkers
node buildWorkers.js
```
