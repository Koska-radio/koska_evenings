const axios = require('axios');

exports.handler = async function(event, context) {
  // CORS headers for browser requests
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
  };

  // Handle preflight OPTIONS request
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: '',
    };
  }

  try {
    // Access environment variables at runtime (server-side only).
    // EVENINGS_API_KEY / EVENINGS_API_URL are the current names. The REACT_APP_*
    // names are deprecated (decision D4): CRA inlines any REACT_APP_* var that
    // src/ references into the public bundle. They remain as a fallback until
    // the new vars are set in Netlify; remove the fallback after Phase 5 ships.
    const apiKey = process.env.EVENINGS_API_KEY ?? process.env.REACT_APP_API_KEY;
    const apiUrl =
      process.env.EVENINGS_API_URL ?? process.env.REACT_APP_API_URL ?? 'https://api.evenings.co/v1';

    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: 'API key not configured' }),
      };
    }

    // Make authenticated request to evenings.co API
    const response = await axios.get(`${apiUrl}/tracks/`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    // Return the data to the frontend
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(response.data),
    };
  } catch (error) {
    console.error('Error fetching tracks:', error.message);
    
    return {
      statusCode: error.response?.status || 500,
      headers,
      body: JSON.stringify({
        error: error.message,
        details: error.response?.data || 'Unknown error occurred',
      }),
    };
  }
};
