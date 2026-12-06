// file: netlify/functions/send-link.js
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      body: JSON.stringify({ ok: false, why: 'Method not allowed' }) 
    };
  }
  
  // Stub sementara: balikin sukses biar alur UI jalan
  return {
    statusCode: 200,
    body: JSON.stringify({ ok: true })
  };
};
