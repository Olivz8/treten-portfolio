/**
 * Netlify Serverless Function - Yahoo Finance Proxy
 * Descarga datos históricos de Yahoo Finance sin restricción CORS
 * URL: /.netlify/functions/yahoo?ticker=AAPL
 */

exports.handler = async (event) => {
  try {
    // Obtener ticker del query parameter
    const ticker = event.queryStringParameters?.ticker;

    // Validar que el ticker sea válido (seguridad básica)
    if (!ticker || !/^[A-Z0-9.\-\^]{1,10}$/.test(ticker)) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Ticker inválido o mal formado' })
      };
    }

    // URL de Yahoo Finance con parámetros:
    // interval=1mo: datos mensuales
    // range=6y: últimos 6 años
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1mo&range=6y`;

    // Realizar la petición a Yahoo Finance con User-Agent para evitar bloqueos
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          error: `Yahoo Finance retornó HTTP ${response.status}`,
          ticker
        })
      };
    }

    const data = await response.json();

    // Validar que tenemos datos válidos
    if (!data.chart?.result?.[0]) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          error: `No se encontraron datos para ${ticker}`,
          ticker
        })
      };
    }

    // Devolver los datos con CORS headers permitiendo cualquier origen
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600' // Cache por 1 hora
      },
      body: JSON.stringify(data)
    };

  } catch (error) {
    console.error('Error en función yahoo:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: error.message,
        type: 'fetch_error'
      })
    };
  }
};
