// Cloudflare Worker for the "Request a quote" form.
//
// Checks the Turnstile captcha, then forwards the message to Google Forms,
// so it lands in the same kind of response sheet as before.
//
// Set these under the Worker's Settings > Variables and Secrets (type: Secret).
// Never put their values in this file, which is public:
//   TURNSTILE_SECRET  the Turnstile widget's secret key
//   GOOGLE_FORM_ID    the long ID between /d/e/ and /viewform in the form's link

const ALLOWED_ORIGINS = [
    'https://coloradofabpartners.com',
    'https://www.coloradofabpartners.com',
];

// Google Form field names, with the longest value accepted for each.
const FIELDS = {
    'entry.992021870': { max: 200, required: true },    // Name
    'emailAddress': { max: 320, required: true },       // Email
    'entry.807075455': { max: 200, required: false },   // Company
    'entry.1478099137': { max: 10000, required: true }, // Project details
};

const MAX_BODY_BYTES = 64 * 1024;

function reply(status, result, origin) {
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
    if (origin) {
        headers['Access-Control-Allow-Origin'] = origin;
    }
    return new Response(JSON.stringify({ result }), { status, headers });
}

async function passesCaptcha(token, request, env) {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
    const ip = request.headers.get('CF-Connecting-IP');
    if (ip) {
        body.set('remoteip', ip);
    }
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const outcome = await response.json();
    if (!outcome.success) {
        console.log('Captcha rejected:', outcome['error-codes']);
    }
    return outcome.success === true;
}

async function sendToGoogle(data, env) {
    const response = await fetch(`https://docs.google.com/forms/d/e/${env.GOOGLE_FORM_ID}/formResponse`, {
        method: 'POST',
        body: data,
    });
    // A form that has stopped accepting responses redirects to /closedform.
    return response.ok && !response.url.includes('closedform');
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin');
        if (!ALLOWED_ORIGINS.includes(origin)) {
            return reply(403, 'forbidden');
        }
        if (request.method !== 'POST') {
            return reply(405, 'method-not-allowed', origin);
        }
        if (!env.TURNSTILE_SECRET || !env.GOOGLE_FORM_ID) {
            console.error('TURNSTILE_SECRET or GOOGLE_FORM_ID is not set.');
            return reply(500, 'not-configured', origin);
        }

        const raw = await request.text();
        if (raw.length > MAX_BODY_BYTES) {
            return reply(413, 'too-large', origin);
        }
        const input = new URLSearchParams(raw);

        const data = new URLSearchParams();
        for (const [name, rule] of Object.entries(FIELDS)) {
            const value = (input.get(name) || '').trim();
            if ((rule.required && !value) || value.length > rule.max) {
                return reply(400, 'invalid-fields', origin);
            }
            data.set(name, value);
        }

        const token = input.get('cf-turnstile-response');
        if (!token) {
            return reply(403, 'captcha-failed', origin);
        }

        try {
            if (!await passesCaptcha(token, request, env)) {
                return reply(403, 'captcha-failed', origin);
            }
            if (!await sendToGoogle(data, env)) {
                console.error('Google Forms did not accept the submission.');
                return reply(502, 'delivery-failed', origin);
            }
        } catch (error) {
            console.error('Submission failed:', error);
            return reply(502, 'delivery-failed', origin);
        }

        return reply(200, 'sent', origin);
    },
};
