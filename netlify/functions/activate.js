// file: netlify/functions/activate.js
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      body: JSON.stringify({ ok: false, why: 'Method not allowed' }) 
    };
  }

  try {
    const { email, magicCode, customName } = JSON.parse(event.body || '{}');
    
    if (!email || !magicCode) {
      return {
        statusCode: 400,
        body: JSON.stringify({ ok: false, why: 'Email dan Token wajib diisi.' })
      };
    }

    // Stub sementara: balikin sukses agar UI bisa lanjut ke Step 3
    return {
      statusCode: 200,
      body: JSON.stringify({ 
        ok: true, 
        order: customName || 'FebzTzy',
        message: 'Aktivasi berhasil'
      })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ ok: false, why: 'Format request tidak valid.' })
    };
  }
};
