# Starfruit Express - Yelp Restaurant Finder

🚀 **Live Demo**: https://starfruit-express-challenge.onrender.com/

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

## Approach 

I built this as a small client-server app using vanilla JavaScript on the frontend and Node.js/Express on the backend.  
The backend acts as a Yelp proxy so the API key stays secure and CORS is handled cleanly.  
For accuracy, the server resolves city coordinates first, then searches restaurants within a 5-mile radius and returns normalized fields for the UI.  
I kept the code intentionally simple: focused functions, minimal dependencies, and clear request/response flow.  
The interface prioritizes practical feedback with loading, empty, and error states so users always understand what is happening.

---

## Handling Accuracy & Edge Cases

**Location Accuracy:**
- City names are resolved to coordinates before restaurant search
- Search radius is capped at 5 miles (8000 meters) from the city center
- Results are queried by `latitude`/`longitude` + `radius` to keep city relevance tight

**Edge Cases Handled:**
- Empty or missing city input returns validation errors
- Overly long or malformed city input is rejected safely
- Invalid/non-specific locations return user-friendly API feedback
- Rate limiting and transient upstream failures are retried once, then surfaced clearly
- Timeout and connectivity issues show actionable messages
- Missing restaurant fields (like image/coordinates) degrade gracefully with fallbacks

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
