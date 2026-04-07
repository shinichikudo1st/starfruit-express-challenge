# Starfruit Express - Yelp Restaurant Finder

🚀 **Live Demo**: [Coming Soon - Will be deployed on Railway/Render]

---

## Project Overview

A lightweight JavaScript web application that fetches real restaurant data from the Yelp Fusion API based on user-provided city names. The app displays accurate, relevant results with clean UI and handles edge cases like invalid cities, API errors, and location accuracy.

---

## How to Run Locally

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Yelp Fusion API key ([Get one here](https://www.yelp.com/developers/v3/manage_app))

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd starfruit_express
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   - Create a `.env` file in the root directory
   - Copy the contents from `.env.example` (see below)
   - Add your Yelp API key

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open in browser**
   - Navigate to `http://localhost:3000`

---

## Environment Variables Setup

Create a `.env` file in the root directory with the following:

```
YELP_API_KEY=your_yelp_api_key_here
PORT=3000
NODE_ENV=development
```

**How to get your Yelp API Key:**
1. Go to https://www.yelp.com/developers/v3/manage_app
2. Create a new app (or use existing)
3. Copy the API Key from your app dashboard
4. Paste it into the `.env` file

---

## Approach & Design Decisions

This application uses a simple client-server architecture where the Express backend acts as a secure proxy to the Yelp API, preventing CORS issues and keeping the API key hidden from the client. The frontend uses vanilla JavaScript for DOM manipulation and fetch API for HTTP requests, keeping dependencies minimal. To ensure location accuracy, the app uses Yelp's Geocoding API to validate city names and enforces a 5-mile search radius centered on the city's coordinates, filtering out irrelevant results. The UI provides immediate feedback for loading states, errors, and empty results to enhance user experience.

---

## Handling Accuracy & Edge Cases

**Location Accuracy:**
- City names are geocoded to exact coordinates before searching restaurants
- Search radius is limited to 5 miles (8000 meters) from city center
- Results outside city boundaries are filtered out on the server side

**Edge Cases Handled:**
- Invalid or non-existent city names (displays user-friendly error)
- API rate limiting and network failures (retry logic with exponential backoff)
- Empty search results (clear messaging to user)
- Malformed input (trimming, validation before API call)
- Missing or incomplete restaurant data (graceful degradation with fallback values)
- API key errors (clear setup instructions)

---

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express
- **API**: Yelp Fusion API v3
- **Deployment**: Railway or Render
- **Environment Management**: dotenv

---

## Project Structure

```
starfruit_express/
├── public/
│   ├── index.html          # Main HTML file
│   ├── styles.css          # UI styling
│   └── app.js              # Client-side JavaScript
├── src/
│   ├── server.js           # Express server setup
│   ├── routes/
│   │   └── yelp.js         # Yelp API route handlers
│   ├── services/
│   │   └── yelpService.js  # Yelp API interaction logic
│   └── utils/
│       └── validator.js    # Input validation utilities
├── .env.example            # Environment variables template
├── .gitignore              # Git ignore rules
├── package.json            # Dependencies and scripts
└── README.md               # This file
```

---

## API Endpoints

### `GET /api/restaurants?city={cityName}`

Fetches restaurants for a given city.

**Query Parameters:**
- `city` (required): Name of the city (e.g., "San Francisco", "New York")

**Response Format:**
```json
{
  "success": true,
  "data": {
    "city": "San Francisco",
    "coordinates": {
      "latitude": 37.7749,
      "longitude": -122.4194
    },
    "restaurants": [
      {
        "name": "Restaurant Name",
        "rating": 4.5,
        "address": "123 Main St, San Francisco, CA 94102",
        "coordinates": {
          "latitude": 37.7749,
          "longitude": -122.4194
        }
      }
    ]
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "City not found. Please check the spelling and try again."
}
```

---

## Features

✅ Real-time restaurant search by city name
✅ Accurate geolocation-based filtering
✅ Clean, responsive UI
✅ Error handling and loading states
✅ No unnecessary dependencies
✅ Production-ready deployment configuration

---

## Development Guidelines

- Keep functions small and focused (single responsibility)
- Use async/await for all asynchronous operations
- Avoid console.log in production code
- Comment only where logic is non-obvious
- No over-engineering or unnecessary abstractions

---

## License

This project is for technical assessment purposes.
