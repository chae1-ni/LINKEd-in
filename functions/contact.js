export async function onRequestPost(context) {
  const { request, env } = context;
  
  // CORS headers
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };
  
  try {
    const body = await request.json();
    const { name, email, message } = body;
    
    // Basic validation
    if (!name || !email || !message) {
      return new Response(
        JSON.stringify({ error: 'All fields are required' }),
        { status: 400, headers }
      );
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: 'Invalid email address' }),
        { status: 400, headers }
      );
    }
    
    // Rate limiting check (using KV if available)
    // You'd set up KV namespace in Cloudflare dashboard
    
    // Option 1: Send via external email service (e.g., Resend, SendGrid)
    // You'd add your API key as an environment variable in Cloudflare
    if (env.RESEND_API_KEY) {
      const emailResponse = await fetch('[api.resend.com](https://api.resend.com/emails)', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'portfolio@yourdomain.com',
          to: 'your-email@example.com',
          subject: `Portfolio Contact: ${name}`,
          text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
        }),
      });
      
      if (!emailResponse.ok) {
        throw new Error('Failed to send email');
      }
    }
    
    // Option 2: Store in D1 database
    if (env.DB) {
      await env.DB.prepare(
        'INSERT INTO contacts (name, email, message, created_at) VALUES (?, ?, ?, ?)'
      ).bind(name, email, message, new Date().toISOString()).run();
    }
    
    return new Response(
      JSON.stringify({ success: true, message: 'Message received!' }),
      { status: 200, headers }
    );
    
  } catch (error) {
    console.error('Contact form error:', error);
    return new Response(
      JSON.stringify({ error: 'Server error. Please try again.' }),
      { status: 500, headers }
    );
  }
}

// Handle CORS preflight
export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
